import { takeRecording } from "./recordedClip";
import { CameraTurns } from "./CameraTurns";
import { ImportRecording } from "./ImportRecording";
import { reconstruct } from "./reconstruction";
import { AIVideoReview } from "./AIVideoReview";
import { useState, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Replay, TurnRecorder } from "./Replay";
import { readReplay } from "./reconstruction";
import { importSequence } from "./PracticeTools";
import { clock, value, type Solve } from "./stats";
import { useStudio, update } from "./store";
import { advice, analyze, empty, phases, motionRanges } from "./report";
export function Analysis() {
  const history = useStudio((s) => s.history);
  const [index, select] = useState(0);
  const [params] = useSearchParams();
  if (params.has("moves")) {
    try {
      const replay = readReplay(params);
      return <Replay key={params.toString()} {...replay} />;
    } catch {
      return <p role="alert">Invalid replay link.</p>;
    }
  }
  if (params.has("result")) {
    const sequence = importSequence(params.toString()),
      ms = Number(params.get("result")),
      penalty = params.get("penalty");
    if (
      sequence === undefined ||
      !Number.isSafeInteger(ms) ||
      ms <= 0 ||
      !["OK", "+2", "DNF"].includes(penalty || "")
    )
      return <p role="alert">Invalid result link.</p>;
    return (
      <section>
        <h2>Shared solve</h2>
        <p>
          {penalty === "DNF"
            ? "DNF"
            : clock(ms + (penalty === "+2" ? 2000 : 0)) + " s"}{" "}
          · {penalty}
        </p>
        <p className="notation">{sequence}</p>
        <Link to={"/cube-lab?" + new URLSearchParams({ scramble: sequence })}>
          Open scramble
        </Link>
      </section>
    );
  }
  if (!history.length)
    return (
      <section>
        <ImportRecording onImport={() => select(0)} />
        <TurnRecorder />
        <h2>No times yet</h2>
        <Link className="textlink" to="/timer">
          Log your first solve
        </Link>
      </section>
    );
  return (
    <>
      <ImportRecording onImport={() => select(0)} />
      <TurnRecorder />
      <select
        aria-label="Solve to review"
        value={index}
        onChange={(e) => select(+e.target.value)}
      >
        {history.map((s, i) => (
          <option key={s.at} value={i}>
            {clock(value(s))} · {new Date(s.at).toLocaleString()} {s.name}
          </option>
        ))}
      </select>
      <ReviewForm key={history[index].at} s={history[index]} />
    </>
  );
}
function ReviewForm({ s }: { s: Solve }) {
  const old = s.review || empty;
  const [r, edit] = useState(old),
    [end, input] = useState(old.ends.join(" ")),
    [ranges, mark] = useState(old.pauses.map((p) => p.join("-")).join(" ")),
    [error, warn] = useState(""),
    [saved, flag] = useState(false);
  const h = useStudio((t) => t.history);
  const report = analyze(s, old);
  const [url, set] = useState(() => {
      const blob = takeRecording(s.at);
      return blob ? URL.createObjectURL(blob) : "";
    }),
    [result, hint] = useState(""),
    [running, run] = useState(false);
  const player = useRef<HTMLVideoElement>(null),
    cancel = useRef(false);
  useEffect(
    () => () => {
      cancel.current = true;
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function inspect() {
    const v = player.current!;
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 48;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    let prev: Uint8ClampedArray | undefined;
    const frames: [number, number][] = [];
    run(true);
    cancel.current = false;
    warn("");
    hint("");
    try {
      v.currentTime = 0;
      v.muted = true;
      await v.play();
      let t = -1;
      while (
        !v.ended &&
        !v.paused &&
        !cancel.current &&
        v.currentTime < s.ms / 1000
      ) {
        if (v.currentTime - t > 0.09) {
          t = v.currentTime;
          ctx.drawImage(v, 0, 0, 64, 48);
          const pixels = ctx.getImageData(0, 0, 64, 48).data;
          if (prev) {
            let diff = 0;
            for (let i = 0; i < pixels.length; i += 4)
              diff += Math.abs(pixels[i + 1] - prev[i + 1]);
            frames.push([t, diff / 3072]);
          }
          prev = pixels;
        }
        await new Promise((res) => setTimeout(res, 45));
      }
      if (cancel.current) return;
      if (!v.ended && v.currentTime < s.ms / 1000) throw Error();
      const segments = motionRanges(
        frames,
        Math.min(v.currentTime, s.ms / 1000),
      );
      hint(
        segments.length
          ? "Uncertain · Low-motion intervals in seconds: " +
              segments
                .map(([a, b]) => a.toFixed(2) + "-" + b.toFixed(2))
                .join(" ")
          : "No low-motion intervals above 0.5 s found.",
      );
    } catch {
      warn("Playback interrupted or unsupported. Review manually.");
    } finally {
      v.pause();
      run(false);
    }
  }
  function save() {
    try {
      const review = {
        ...r,
        turnTimes: r.turnTimes,
        ends: end.trim() ? end.trim().split(/\s+/).map(Number) : [],
        pauses: ranges.trim()
          ? ranges
              .trim()
              .split(/\s+/)
              .map((pair) => {
                if (!/^\d+(\.\d+)?-\d+(\.\d+)?$/.test(pair))
                  throw Error("Use pause ranges like 2-2.8");
                return pair.split("-").map(Number);
              })
          : [],
      };
      analyze(s, review);
      update({ history: h.map((x) => (x === s ? { ...s, review } : x)) });
      flag(true);
      warn("");
    } catch (e) {
      warn((e as Error).message);
    }
  }
  const { turns, splits, total, longest, mean, rotations, tps, verified } =
    report;
  const slow = splits.indexOf(Math.max(...splits));
  return (
    <>
      <section>
        <div className="eyebrow">Recorded time · {s.penalty}</div>
        <Link
          to={
            "/analysis?" +
            new URLSearchParams({
              scramble: s.sequence,
              result: String(Math.round(s.ms)),
              penalty: s.penalty,
            })
          }
        >
          Shareable result link
        </Link>
        <h1>
          {clock(value(s))} {s.penalty !== "DNF" && "s"}
        </h1>
        <p>
          {s.name} {s.tags} {s.notes}
        </p>
        <p>
          {turns
            ? turns.moves +
              " moves · " +
              turns.htm +
              " HTM · " +
              turns.qtm +
              " QTM · " +
              rotations +
              " rotations · " +
              tps!.toFixed(2) +
              " HTM/s · " +
              (verified
                ? "Replay verified"
                : "Uncertain · replay does not solve this scramble")
            : "Move count and TPS unavailable until you enter moves."}
        </p>
        {splits.length > 0 && (
          <>
            <h2>
              CFOP timeline · {old.turnTimes ? "recorded turns" : "manual"}
            </h2>
            {splits.map((n, i) => (
              <div className="my-3" key={i}>
                {phases[i]} · {n.toFixed(2)} s
                <progress max={s.ms / 1000} value={n} />
              </div>
            ))}
          </>
        )}
        <p>
          {total
            ? "Marked pauses · " +
              total.toFixed(2) +
              " s total · " +
              longest.toFixed(2) +
              " s longest · " +
              mean.toFixed(2) +
              " s mean"
            : "Pauses unavailable"}
        </p>
        <h2>Practice plan</h2>
        <p>{advice(h.slice(h.indexOf(s)))}</p>
        {slow >= 0 && (
          <p>
            {phases[slow]} took the most time ({splits[slow].toFixed(2)} s).{" "}
            {
              [
                "Plan all four cross pieces before turning.",
                "Do five slow pair insertions while tracking the next corner.",
                "Identify the top pattern before starting each orientation drill.",
                "Practise recognizing the permutation from two sides.",
              ][slow]
            }{" "}
            Compare your next five splits.
          </p>
        )}
        {total > 0 && (
          <p>
            Your longest marked pause was {longest.toFixed(2)} s. Replay that
            transition three times slowly, then try to halve the pause.
          </p>
        )}
        {rotations > 2 && (
          <p>
            You logged {rotations} rotations. Try the same scramble with one
            fewer by inserting a pair into a back slot.
          </p>
        )}
      </section>
      <section className="stack">
        {old.moves && (
          <Replay
            key={old.moves}
            sequence={s.sequence}
            moves={old.moves}
            ms={s.ms}
            turnTimes={old.turnTimes}
          />
        )}
        <h2>Video review</h2>
        <small>
          Choose a clip starting at the first turn. Motion analysis plays the
          video once and estimates still periods. Hand motion and camera shake
          can obscure pauses. Confirm ranges manually below.
        </small>
        <input
          type="file"
          aria-label="Solve video"
          disabled={running}
          accept="video/webm,video/mp4"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (
              file.size > 150 * 1024 * 1024 ||
              !["video/webm", "video/mp4"].includes(file.type)
            ) {
              warn("Choose MP4 or WebM up to 150 MB.");
              return;
            }
            set(URL.createObjectURL(file));
            hint("");
            warn("");
          }}
        />
        {url && (
          <>
            <video
              ref={player}
              className="preview"
              playsInline
              controls
              src={url}
            />
            <button
              onClick={() => {
                if (running) cancel.current = true;
                else inspect();
              }}
            >
              {running ? "Cancel analysis" : "Estimate low motion"}
            </button>
          </>
        )}
        {url && (
          <CameraTurns
            key={url}
            player={player}
            url={url}
            sequence={s.sequence}
            seconds={s.ms / 1000}
            accept={(turns) => {
              const moves = turns.map((t) => t.move).join(" "),
                turnTimes = turns.map((t) => t.ms),
                model = reconstruct(s.sequence, moves);
              edit({ ...r, moves, turnTimes });
              flag(false);
              if (model.complete)
                input(
                  model.boundaries
                    .map((i) => (turnTimes[i - 1] || 0) / 1000)
                    .join(" "),
                );
            }}
          />
        )}
        <div role="status">{result}</div>
        <AIVideoReview
          key={url}
          solve={s}
          url={url}
          seek={(seconds) => {
            if (player.current) {
              player.current.pause();
              player.current.currentTime = seconds;
            }
          }}
        />
        <h2>Manual annotations</h2>
        <small>Scramble · {s.sequence}</small>
        <div className="stack" onChange={() => flag(false)}>
          {(["moves", "events", "session", "method", "cube"] as const).map(
            (key, i) => (
              <label key={key}>
                {
                  [
                    "Executed moves",
                    "Events with times · regrips, lockups, skips",
                    "Session",
                    "Method",
                    "Cube",
                  ][i]
                }
                <input
                  className="w-full"
                  value={r[key]}
                  onChange={(e) =>
                    edit({
                      ...r,
                      [key]: e.target.value,
                      turnTimes: key === "moves" ? undefined : r.turnTimes,
                    })
                  }
                />
              </label>
            ),
          )}
          <label>
            Cross, F2L and OLL end times in seconds
            <input
              className="w-full"
              placeholder="3.2 14 19.3"
              value={end}
              onChange={(e) => input(e.target.value)}
            />
          </label>
          <label>
            Confirmed pause ranges in seconds
            <input
              className="w-full"
              placeholder="3-3.7 12-12.5"
              value={ranges}
              onChange={(e) => mark(e.target.value)}
            />
          </label>
        </div>
        {error && <div role="alert">{error}</div>}
        <button className="primary" onClick={save}>
          Save annotations
        </button>
        {saved && <span role="status">Report updated</span>}
      </section>
    </>
  );
}
