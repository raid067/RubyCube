import { useEffect, useRef, useState, type RefObject } from "react";
import { apply, isSolved } from "./cube";
import { scanTurns } from "./scanTurns";
import { type Point, type TimedTurn } from "./turnTracking";
export function CameraTurns({
  player,
  url,
  sequence,
  seconds,
  accept,
}: {
  player: RefObject<HTMLVideoElement | null>;
  url: string;
  sequence: string;
  seconds: number;
  accept: (turns: TimedTurn[]) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    reference = useRef<ImageData | null>(null),
    job = useRef<AbortController | null>(null);
  const [points, setPoints] = useState<Point[]>([]),
    [start, setStart] = useState<number | null>(null),
    [progress, tick] = useState<number | null>(null),
    [result, setResult] = useState<Awaited<
      ReturnType<typeof scanTurns>
    > | null>(null),
    [message, say] = useState("");
  useEffect(() => () => job.current?.abort(), []);
  const [chosen, pick] = useState<number | null>(null),
    [correction, choose] = useState("R");
  const initial = apply(sequence),
    busy = progress !== null;
  function correct(action: "insert" | "replace" | "remove") {
    if (!result || start === null) return;
    const turns = result.turns.slice();
    if (action === "insert") {
      const ms = Math.round(
        ((player.current?.currentTime ?? start) - start) * 1000,
      );
      if (ms < 0 || ms > seconds * 1000) {
        say("Seek to a time inside the solve.");
        return;
      }
      turns.push({ move: correction, ms });
      turns.sort((a, b) => a.ms - b.ms);
    } else if (chosen !== null && turns[chosen]) {
      if (action === "remove") turns.splice(chosen, 1);
      else turns[chosen] = { ...turns[chosen], move: correction };
    }
    pick(null);
    setResult({ ...result, turns });
    say("Draft updated.");
  }
  function capture() {
    const v = player.current,
      c = canvas.current;
    if (!v || !c || v.readyState < 2) {
      say("Wait for a video frame to load.");
      return;
    }
    v.pause();
    const scale = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * scale);
    c.height = Math.round(v.videoHeight * scale);
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(v, 0, 0, c.width, c.height);
    reference.current = ctx.getImageData(0, 0, c.width, c.height);
    setPoints([]);
    pick(null);
    setStart(v.currentTime);
    setResult(null);
    say("");
  }
  useEffect(() => {
    const c = canvas.current;
    if (!c || !reference.current) return;
    const ctx = c.getContext("2d")!;
    ctx.putImageData(reference.current, 0, 0);
    points.forEach((p, i) => {
      ctx.fillStyle = ["#fff", "#6af", "#ff5"][Math.floor(i / 4)];
      ctx.beginPath();
      ctx.arc(p.x * c.width, p.y * c.height, 4, 0, 2 * Math.PI);
      ctx.fill();
    });
  }, [points]);
  async function scan() {
    if (start === null || !reference.current) return;
    const ctl = new AbortController();
    job.current = ctl;
    tick(0);
    say("");
    setResult(null);
    const corners = [0, 1, 2, 3, 3, 2, 4, 5, 2, 1, 6, 4].map((i) => points[i]);
    try {
      const data = await scanTurns(
        url,
        start,
        seconds,
        initial,
        corners,
        reference.current,
        ctl.signal,
        tick,
      );
      if (!ctl.signal.aborted) setResult(data);
    } catch (e) {
      say(ctl.signal.aborted ? "Tracking canceled." : (e as Error).message);
    } finally {
      tick(null);
    }
  }
  function seek(t: number) {
    const v = player.current;
    if (v) {
      v.pause();
      v.currentTime = t;
    }
  }
  const order = [
    "back-left corner of the top face",
    "back-right corner of the top face",
    "corner where all three faces meet",
    "front-left corner of the top face",
    "bottom corner directly below the three-face junction",
    "bottom-left corner of the front face",
    "bottom-back corner of the right face",
  ];
  const diagram = [
    [62, 9],
    [109, 29],
    [62, 49],
    [15, 29],
    [62, 92],
    [15, 72],
    [109, 72],
  ];
  return (
    <details>
      <summary>Reconstruct turns from video · beta</summary>
      <p>
        Use a steady, unmirrored view of the top, front and right faces. Start
        with the displayed scramble and all six colors visible. Keep the cube
        near its starting position. Slow turns with clear stickers work best.
      </p>
      <p className="notation">Scramble · {sequence}</p>
      <div className="row">
        <label>
          Review speed{" "}
          <select
            defaultValue="1"
            onChange={(e) => {
              if (player.current)
                player.current.playbackRate = Number(e.target.value);
            }}
          >
            {[0.25, 0.5, 1].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={() =>
            seek(Math.max(0, (player.current?.currentTime || 0) - 0.05))
          }
        >
          Back 0.05 s
        </button>
        <button onClick={() => seek((player.current?.currentTime || 0) + 0.05)}>
          Forward 0.05 s
        </button>
      </div>
      <button disabled={busy} onClick={capture}>
        Use current frame as start
      </button>
      {start !== null && (
        <>
          <svg
            width="124"
            height="104"
            viewBox="0 0 124 104"
            role="img"
            aria-label="Calibration diagram. The highlighted corner is next."
          >
            <path
              d="M62 9L109 29V72L62 92L15 72V29ZM15 29L62 49L109 29M62 49V92"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            {diagram.map(([x, y], i) => (
              <g key={i}>
                <circle
                  cx={x}
                  cy={y}
                  r={8}
                  fill={i === points.length ? "#ffdc64" : "#d4dfeb"}
                />
                <text
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  fill="#111"
                  fontSize="11"
                >
                  {i + 1}
                </text>
              </g>
            ))}
          </svg>
          <p>
            {points.length < 7
              ? "Tap corner " +
                (points.length + 1) +
                ": " +
                order[points.length] +
                "."
              : "All three faces marked."}{" "}
            · {points.length}/7
          </p>
        </>
      )}
      <canvas
        ref={canvas}
        aria-label="Mark corners on the starting frame"
        hidden={start === null}
        style={{ width: "100%", maxWidth: 560, cursor: "crosshair" }}
        onClick={(e) => {
          if (busy || points.length >= 7) return;
          const b = e.currentTarget.getBoundingClientRect();
          setPoints([
            ...points,
            {
              x: (e.clientX - b.left) / b.width,
              y: (e.clientY - b.top) / b.height,
            },
          ]);
        }}
      />
      {start !== null && (
        <div className="row">
          <button
            disabled={busy || !points.length}
            onClick={() => {
              setPoints(points.slice(0, -1));
              setResult(null);
            }}
          >
            Undo corner
          </button>
          <button disabled={points.length !== 7 || busy} onClick={scan}>
            Track face turns
          </button>
          {busy && (
            <button onClick={() => job.current?.abort()}>
              Cancel tracking
            </button>
          )}
        </div>
      )}
      {busy && (
        <progress
          aria-label="Turn tracking progress"
          max={100}
          value={progress!}
        />
      )}
      <p role="status">{message}</p>
      {result && (
        <>
          <p>
            {result.turns.length} proposed moves ·{" "}
            {result.turns.length &&
            isSolved(apply(result.turns.map((t) => t.move).join(" "), initial))
              ? "Sequence reaches solved"
              : "Incomplete reconstruction"}
          </p>
          <div className="row">
            {result.turns.map((t, i) => (
              <button
                aria-pressed={chosen === i}
                key={i}
                onClick={() => {
                  seek(start! + t.ms / 1000);
                  pick(i);
                  choose(t.move);
                }}
              >
                {t.move} · {(t.ms / 1000).toFixed(2)} s
              </button>
            ))}
          </div>
          <details>
            <summary>Correct the move list</summary>
            <p>
              Select a timestamp above to replace or remove its turn. To add a
              missed turn, pause the video at that moment.
            </p>
            <label>
              Move{" "}
              <select
                value={correction}
                onChange={(e) => choose(e.target.value)}
              >
                {Array.from("URFDLBMESxyzurfdlb")
                  .flatMap((f) => [f, f + "'", f + "2"])
                  .map((m) => (
                    <option key={m}>{m}</option>
                  ))}
              </select>
            </label>
            <button onClick={() => correct("insert")}>
              Insert at playhead
            </button>
            <button
              disabled={chosen === null}
              onClick={() => correct("replace")}
            >
              Replace selected turn
            </button>
            <button
              disabled={chosen === null}
              onClick={() => correct("remove")}
            >
              Remove selected turn
            </button>
          </details>
          {result.gaps.map((g) => (
            <button key={g.start} onClick={() => seek(g.start)}>
              Review unclear frames · {g.start.toFixed(2)}–{g.end.toFixed(2)} s
            </button>
          ))}
          <p>
            Repeated or hidden moves can be missed. Check the footage before
            saving. Move timestamps are relative to the chosen start.
          </p>
          <button
            disabled={!result.turns.length}
            onClick={() => {
              accept(result.turns);
              say(
                "Draft copied to annotations. Review the moves and choose Save annotations.",
              );
            }}
          >
            Use these moves in annotations
          </button>
        </>
      )}
    </details>
  );
}
