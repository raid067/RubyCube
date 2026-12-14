import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { Viewer } from "./Viewer";
import { LabCube } from "./LabCube";
import { apply, counts, isSolved, invert, simplify } from "./cube";
import { clock } from "./stats";
import { useStudio, update } from "./store";
import { phases, empty } from "./report";
import { reconstruct } from "./reconstruction";
import WorkerClass from "./worker?worker&inline";

export function TurnRecorder() {
  const sequence = useStudio((s) => s.sequence);
  const [record, set] = useState<{
    sequence: string;
    start: number;
    moves: string[];
    times: number[];
  } | null>(null);
  const [message, say] = useState("");
  function turn(move: string) {
    if (!record) return;
    const moves = [...record.moves, move],
      ms = Math.max(1, Math.round(performance.now() - record.start)),
      times = [...record.times, ms];
    const notation = moves.join(" ");
    if (isSolved(apply(notation, apply(record.sequence)))) {
      const { boundaries } = reconstruct(record.sequence, notation);
      const ends = boundaries.map((i) => (times[i - 1] || 0) / 1000);
      update((s) => ({
        history: [
          {
            sequence: record.sequence,
            ms,
            at: Date.now(),
            penalty: "OK",
            source: "Virtual cube",
            review: {
              ...empty,
              moves: notation,
              ends,
              turnTimes: times,
              session: s.session || "Default",
            },
          },
          ...s.history,
        ],
      }));
      set(null);
      say(
        "Solved in " +
          clock(ms) +
          " s. Open the newest solve below to replay it.",
      );
    } else set({ ...record, moves, times });
  }
  return (
    <details>
      <summary>Record a virtual solve</summary>
      <p>
        The clock starts when you press Start. Turn the virtual cube to record
        moves and CFOP splits. The solve saves when the cube is solved.
      </p>
      {record ? (
        <>
          <LabCube
            doubles
            cube={apply(record.moves.join(" "), apply(record.sequence))}
            turn={turn}
          />
          <p>{record.moves.join(" ")}</p>
          <button onClick={() => set(null)}>Discard recording</button>
        </>
      ) : (
        <button
          disabled={isSolved(apply(sequence))}
          onClick={() => {
            say("");
            set({ sequence, start: performance.now(), moves: [], times: [] });
          }}
        >
          Start on current scramble
        </button>
      )}
      <span role="status">{message}</span>
    </details>
  );
}
export function Replay({
  sequence,
  moves,
  ms,
  turnTimes,
}: {
  sequence: string;
  moves: string;
  ms: number;
  turnTimes?: number[];
}) {
  const model = useMemo(() => reconstruct(sequence, moves), [sequence, moves]);
  const [step, seek] = useState(0),
    [playing, play] = useState(false),
    [answer, setAnswer] = useState(""),
    [busy, wait] = useState(false);
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    if (!playing) return;
    if (step >= model.tokens.length) {
      play(false);
      return;
    }
    const delay = turnTimes
      ? turnTimes[step] - (turnTimes[step - 1] || 0)
      : 500;
    const t = setTimeout(() => seek(step + 1), delay);
    return () => clearTimeout(t);
  }, [step, playing, model, turnTimes]);
  function compare() {
    wait(true);
    setAnswer("");
    const job = new WorkerClass();
    worker.current = job;
    function finish(message: string) {
      setAnswer(message);
      wait(false);
      job.terminate();
    }
    job.onmessage = ({ data }) => {
      if (data.error || !isSolved(apply(data.moves, model.states[0])))
        return finish("Reference solution unavailable.");
      const inverse=simplify(invert(sequence));
      const candidate=counts(inverse).htm<counts(data.moves).htm ? inverse:data.moves;
      const n = counts(candidate).htm;
      finish(
        "Short reference: " +
          n +
          " HTM. Your solve: " +
          model.htm +
          " HTM. " +
          (candidate || "Already solved") + (candidate===data.moves?" (two-phase solver)":" (inverse scramble)"),
      );
    };
    job.onerror = () => finish("Solver unavailable. Try again.");
    job.postMessage(model.states[0]);
  }
  const link = new URLSearchParams({
    scramble: sequence,
    moves,
    ms: String(Math.round(ms)),
  });
  if (turnTimes) link.set("times", turnTimes.join(","));
  return (
    <section className="stack">
      <h2>Reconstruction</h2>
      <Viewer cube={model.states[step]} />
      <div className="row">
        <button
          disabled={!step}
          onClick={() => {
            play(false);
            seek(step - 1);
          }}
        >
          Back
        </button>
        <button
          onClick={() => {
            if (step === model.tokens.length) seek(0);
            play(!playing);
          }}
        >
          {playing ? "Pause" : "Play replay"}
        </button>
        <button
          disabled={step >= model.tokens.length}
          onClick={() => {
            play(false);
            seek(step + 1);
          }}
        >
          Forward
        </button>
      </div>
      <label>
        Move {step} of {model.tokens.length} ·{" "}
        {model.tokens[step - 1] || "Scrambled"}
        <input
          aria-label="Replay position"
          type="range"
          min={0}
          max={model.tokens.length}
          value={step}
          onChange={(e) => {
            play(false);
            seek(+e.target.value);
          }}
        />
      </label>
      <p>
        {model.htm} HTM · {((1000 * model.htm) / ms).toFixed(2)} turns/s ·{" "}
        {clock(ms)} s
      </p>
      {model.complete ? (
        <>
          <div className="row">
            {[...model.boundaries, model.tokens.length].map((n, i) => (
              <button
                key={i}
                onClick={() => {
                  play(false);
                  seek(n);
                }}
              >
                {phases[i]} · move {n}
              </button>
            ))}
          </div>
          <small>
            Checkpoints mark the first time each CFOP stage appears in order,
            assuming a down-face cross.
          </small>
          <button disabled={busy} onClick={compare}>
            {busy ? "Solving…" : "Compare with two-phase solution"}
          </button>
          <p role="status">{answer}</p>
        </>
      ) : (
        <p>Partial reconstruction</p>
      )}
      {model.loops.map((x) => (
        <p key={x.end}>
          Moves {x.start + 1}–{x.end} return to the same position. Try skipping{" "}
          <code>{model.tokens.slice(x.start, x.end).join(" ")}</code>.
        </p>
      ))}
      {counts(model.shortened).htm < model.htm && (
        <p>
          Combining adjacent turns gives {counts(model.shortened).htm} HTM:{" "}
          {model.shortened || "no turns"}.
        </p>
      )}
      <Link to={"/analysis?" + link}>Shareable replay link</Link>
      <small>
        Copy the link address to share the scramble, moves and elapsed time.
      </small>
    </section>
  );
}
