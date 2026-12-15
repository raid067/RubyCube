import { importSequence } from "./PracticeTools";
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import WorkerClass from "./worker?worker&inline";
import { useStudio } from "./store";
import { apply, parse, counts, invert, faces } from "./cube";
import { validate, verify } from "./validation";
import { Viewer } from "./Viewer";
import { Scene } from "./LazyScene";
import {
  Play,
  Pause,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

const labels = ["top", "right", "front", "bottom", "left", "back"];
import { useOrientation, changeFrame } from "./orientation";
export function Solve() {
  const { colors: names, palette, yellow } = useOrientation();
  const sequence = useStudio((s) => s.sequence);
  const location = useLocation();
  const input = location.state?.scan;
  const [state, change] = useState<string>(() =>
    input
      ? changeFrame(input, yellow)
      : apply(importSequence(location.search) ?? sequence),
  );
  const scan = useStudio((s) => s.scan);
  const [solution, set] = useState<string | null>(null);
  const [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const worker = useRef<Worker | null>(null);
  function stop() {
    worker.current?.terminate();
    worker.current = null;
    wait(false);
  }
  useEffect(() => () => worker.current?.terminate(), []);
  function run() {
    warn("");
    try {
      const { normalized } = validate(state);
      if (normalized === apply("")) {
        set("");
        return;
      }
      const job = new WorkerClass();
      worker.current = job;
      wait(true);
      job.onmessage = ({ data }) => {
        if (worker.current !== job) return;
        stop();
        try {
          if (data.error) throw Error(data.error);
          set(verify(state, data.moves));
        } catch (e) {
          warn((e as Error).message);
        }
      };
      job.onerror = () => {
        stop();
        warn(
          "Solver could not start. Open this app through the local development server and retry.",
        );
      };
      job.postMessage(state);
    } catch (e) {
      warn((e as Error).message);
    }
  }
  if (solution !== null)
    return <Guide initial={state} solution={solution} edit={() => set(null)} />;
  return (
    <div className="split">
      <section>
        <div className="eyebrow">3 × 3 · Input</div>
        <h2 className="my-3">Check your cube</h2>
        <p>
          Start with your current scramble or paste 54 stickers below. Read each
          face left to right, top to bottom, in U R F D L B order.
        </p>
        <textarea
          disabled={busy}
          aria-label="Cube stickers"
          rows={4}
          value={state}
          onChange={(e) => {
            change(e.target.value.toUpperCase().replace(/\s/g, ""));
            warn("");
          }}
        />
        <div className="flex flex-wrap gap-3">
          {names.map((name, i) => (
            <small key={name} style={{ color: palette[i] }}>
              {faces[i]} · {name}
            </small>
          ))}
        </div>
        <div className="my-5 row">
          {busy ? (
            <button onClick={stop}>Cancel</button>
          ) : (
            <>
              <button
                onClick={() => {
                  change(apply(sequence));
                  warn("");
                }}
              >
                Load scramble
              </button>
              {scan && (
                <button
                  onClick={() => {
                    change(changeFrame(scan, yellow));
                    warn("");
                  }}
                >
                  Load scan
                </button>
              )}
              <button className="primary" onClick={run}>
                Solve cube <ArrowRight />
              </button>
            </>
          )}
        </div>
        {busy && <p role="status">Building tables and searching locally…</p>}
        {error && <p role="alert">{error}</p>}
      </section>
      <section>
        <h2 className="mb-6">Face preview</h2>
        {/^[URFDLB]{54}$/.test(state) ? (
          <Viewer cube={state} />
        ) : (
          <p>{state.length} of 54 stickers entered</p>
        )}
      </section>
    </div>
  );
}
export function Guide({
  initial,
  solution,
  edit,
}: {
  initial: string;
  solution: string;
  edit: () => void;
}) {
  const navigate = useNavigate();
  const [pace, setPace] = useState(1);
  const [start, stamp] = useState<number | null>(null),
    [duration, finish] = useState(0);
  const { colors: names, palette } = useOrientation();
  const moves = parse(solution),
    total = moves.length;
  const [index, jump] = useState(0),
    [playing, play] = useState(false),
    [flat, toggle] = useState(false),
    [reset, refresh] = useState(0),
    [transition, turn] = useState(""),
    [message, notify] = useState("");
  const current = apply(moves.slice(0, index).join(" "), initial);
  const next = moves[index] || "",
    face = faces.indexOf(next[0]),
    metrics = counts(solution);
  function go(to: number, auto = false) {
    if (!auto || to === total) play(false);
    turn(to === index + 1 ? next : to === index - 1 ? invert(moves[to]) : "");
    if (start !== null) {
      if (to === total)
        finish(Math.max(1, Math.round(performance.now() - start)));
      else if (to !== index + 1 || auto) {
        stamp(null);
        finish(0);
      }
    }
    jump(to);
  }
  useEffect(() => {
    if (playing) {
      const id = setTimeout(() => go(index + 1, true), 1450 / pace);
      return () => clearTimeout(id);
    }
  }, [index, playing, pace]);
  async function share() {
    try {
      await navigator.clipboard.writeText(solution);
      notify("Moves copied.");
    } catch {
      notify("Select the notation below to copy it manually.");
    }
  }
  return (
    <>
      <div className="row">
        <span className="flex gap-2 items-center text-emerald-400">
          <CheckCircle2 size={18} /> Verified solution
        </span>
        <small>
          {total} moves · {metrics.htm} HTM · {metrics.qtm} QTM ·{" "}
          {total < 9 ? "Short" : total < 19 ? "Medium" : "Long"} sequence
        </small>
        <label>
          Playback speed{" "}
          <select value={pace} onChange={(e) => setPace(+e.target.value)}>
            {[0.5, 1, 1.5, 2].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <button onClick={edit}>Edit cube</button>
      </div>
      <div className="split">
        <section>
          <div className="row">
            <button
              onClick={() => {
                turn("");
                toggle(!flat);
              }}
            >
              {flat ? "3D view" : "2D net"}
            </button>
            {!flat && (
              <button
                onClick={() => {
                  turn("");
                  refresh(reset + 1);
                }}
              >
                Reset view
              </button>
            )}
          </div>
          {flat ? (
            <Viewer cube={current} />
          ) : (
            <Scene
              state={current}
              next={next}
              transition={transition}
              duration={480 / pace}
              reset={reset}
              fallback={() => {
                toggle(true);
                notify("3D unavailable. Showing the 2D net.");
              }}
            />
          )}
          <small>
            {flat
              ? "Letters show face positions."
              : "Drag to orbit · Scroll or pinch to zoom"}
          </small>
        </section>
        <section>
          <div className="eyebrow">
            {next ? "Move " + (index + 1) + " of " + total : "Complete"}
          </div>
          {next ? (
            <>
              <h1
                style={{ color: palette[faces.indexOf(current[face * 9 + 4])] }}
              >
                {next}{" "}
                <span className="arrow">{next.endsWith("'") ? "↺" : "↻"}</span>
              </h1>
              <p>
                Look directly at the {labels[face]} face (
                {names[faces.indexOf(current[face * 9 + 4])]} center). Turn it{" "}
                {next.endsWith("2")
                  ? "half a turn"
                  : next.endsWith("'")
                    ? "90° counterclockwise"
                    : "90° clockwise"}
                .
              </p>
            </>
          ) : (
            <h2 className="my-5">Cube solved</h2>
          )}
          {total > 0 && index === 0 && !playing && start === null && (
            <button onClick={() => stamp(performance.now())}>
              Time guided solve
            </button>
          )}
          {start !== null && next && (
            <p role="status">
              Timing · Confirm each physical turn with Next. Jumping or autoplay
              cancels timing.
            </p>
          )}
          {start !== null && !next && duration > 0 && (
            <>
              <p>
                {(duration / 1000).toFixed(2)} s · Save only if you followed the
                guide.
              </p>
              <button
                onClick={() => {
                  const h = useStudio.getState().history;
                  useStudio.setState({
                    history: [
                      {
                        at: Date.now(),
                        ms: duration,
                        sequence: invert(solution),
                        source: "guided",
                        name: "Guided solve",
                        penalty: "OK",
                        review: {
                          moves: solution,
                          session: "Guided",
                          method: "Two-phase",
                          cube: "3×3",
                          pauses: [],
                          ends: [],
                          events: "",
                        },
                      },
                      ...h,
                    ],
                  });
                  navigate("/analysis");
                }}
              >
                Save guided time
              </button>
            </>
          )}
          <progress max={total || 1} value={total ? index : 1} />
          <div className="flex flex-wrap gap-2 my-5">
            <button
              aria-label="Restart"
              disabled={!index}
              onClick={() => go(0)}
            >
              <RotateCcw />
            </button>
            <button
              aria-label="Previous"
              disabled={!index}
              onClick={() => go(index - 1)}
            >
              <ArrowLeft />
            </button>
            <button disabled={!next} onClick={() => play(!playing)}>
              {playing ? <Pause /> : <Play />}
              {playing ? "Pause" : "Play"}
            </button>
            <button
              className="primary"
              disabled={!next}
              onClick={() => go(index + 1)}
            >
              Next <ArrowRight />
            </button>
          </div>
          {next && (
            <details>
              <summary>Compare before and after</summary>
              <Viewer cube={current} />
              <p>After {next}</p>
              <Viewer cube={apply(next, current)} />
            </details>
          )}
        </section>
      </div>
      {total > 0 && (
        <section>
          <div className="row mb-4">
            <h2>Solution</h2>
            <button onClick={share}>Copy moves</button>
          </div>
          <div className="flex gap-2 flex-wrap">
            {moves.map((m, i) => (
              <button
                key={i}
                aria-label={"Go to move " + (i + 1)}
                className={i === index ? "primary" : ""}
                onClick={() => go(i)}
              >
                {m}
              </button>
            ))}
          </div>
          <p className="notation">{solution}</p>
        </section>
      )}
      <div role="status">{message}</div>
    </>
  );
}
