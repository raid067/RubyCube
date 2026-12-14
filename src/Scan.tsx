import { useOrientation, changeFrame, colorLetter } from "./orientation";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { faces } from "./cube";
import { Viewer } from "./Viewer";
import { validate } from "./validation";
import { sample, locate, type Point } from "./vision";
import { update } from "./store";
const guide: Point[] = [
  [48, 48],
  [432, 48],
  [432, 432],
  [48, 432],
];
const blank = "?".repeat(54);
type Reading = ReturnType<typeof sample>[number];
export function Scan() {
  const { colors, palette, yellow } = useOrientation();
  const [face, pick] = useState(0),
    [paint, choose] = useState(0),
    [past, save] = useState([blank]),
    [message, tell] = useState(""),
    [live, setLive] = useState(false),
    [still, freeze] = useState(false),
    [corners, mark] = useState<Point[]>([]),
    [info, rate] = useState<Reading[]>([]);
  const video = useRef<HTMLVideoElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    stream = useRef<MediaStream | null>(null);
  const navigate = useNavigate(),
    state = past.at(-1)!,
    start = face * 9;
  function stop() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setLive(false);
  }
  useEffect(
    () => () => stream.current?.getTracks().forEach((t) => t.stop()),
    [],
  );
  async function open() {
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      if (!video.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stop();
      stream.current = media;
      video.current.srcObject = media;
      setLive(true);
      tell("");
    } catch {
      tell(
        "No camera access. Use HTTPS or localhost and allow video, or enter colors manually.",
      );
    }
  }
  function replace(text: string) {
    save([
      ...past.slice(-100),
      state.slice(0, start) + text + state.slice(start + 9),
    ]);
    tell("");
    rate([]);
  }
  function read(points: Point[]) {
    try {
      const frame = canvas
        .current!.getContext("2d")!
        .getImageData(0, 0, 480, 480);
      const result = sample(frame, points).map((r) => ({
        ...r,
        letter: colorLetter(r.letter, yellow),
      }));
      replace(result.map((r) => r.letter).join(""));
      rate(result);
      const weak = result.findIndex((r) => r.confidence < 65);
      tell(
        result.some((r) => r.dark)
          ? "Low light. Improve lighting and rescan."
          : result[4].letter !== faces[face]
            ? "Unexpected center. Check face orientation."
            : weak >= 0
              ? "Check sticker " +
                (weak + 1) +
                ". It may be " +
                result[weak].other +
                "."
              : "Review all nine estimates before moving on.",
      );
    } catch (e) {
      tell((e as Error).message);
    }
  }
  function capture() {
    const v = video.current!,
      size = Math.min(v.videoWidth, v.videoHeight);
    if (!size) {
      tell("Waiting for camera…");
      return;
    }
    canvas
      .current!.getContext("2d")!
      .drawImage(
        v,
        (v.videoWidth - size) / 2,
        (v.videoHeight - size) / 2,
        size,
        size,
        0,
        0,
        480,
        480,
      );
    mark([]);
    freeze(true);
    const candidate = locate(
      canvas.current!.getContext("2d")!.getImageData(0, 0, 480, 480),
    );
    mark(candidate || []);
    read(candidate || guide);
    if (!candidate)
      tell((m) => "Grid uncertain. Tap four corners or check manually. " + m);
  }
  function confirmCube() {
    try {
      validate(state);
      update({ scan: changeFrame(state, yellow) });
      navigate("/solve", { state: { scan: changeFrame(state, yellow) } });
    } catch (e) {
      tell((e as Error).message);
    }
  }
  return (
    <div className="split">
      <section>
        <div className="eyebrow">
          Face {face + 1} / 6 · {54 - state.split("?").length + 1} of 54
        </div>
        <h2 className="mt-3">
          Show {colors[face]} · {colors[[5, 0, 0, 2, 0, 0][face]]} edge up
        </h2>
        <p>
          Fit one face in the square. Camera frames stay on this device. You can
          also paint each sticker manually.
        </p>
        <div className="capture" hidden={!live && !still}>
          <video autoPlay playsInline muted ref={video} hidden={still} />
          {live && !still && <div className="gridlines" />}
          <canvas
            hidden={!still}
            ref={canvas}
            width="480"
            height="480"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const p: Point = [
                (480 * (e.clientX - r.left)) / r.width,
                (480 * (e.clientY - r.top)) / r.height,
              ];
              const list = corners.length === 4 ? [p] : [...corners, p];
              mark(list);
              if (list.length === 4) read(list);
            }}
          />
          {still &&
            corners.map(([x, y], i) => (
              <i key={i} style={{ left: x / 4.8 + "%", top: y / 4.8 + "%" }} />
            ))}
        </div>
        {still && (
          <p>
            To correct perspective, tap the four outside corners clockwise
            starting at top left. {corners.length}/4
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {!live ? (
            <button onClick={open}>Enable camera</button>
          ) : (
            <>
              <button
                onClick={() => {
                  stop();
                  freeze(false);
                }}
              >
                Stop camera
              </button>
              <button
                className="primary"
                onClick={() => (still ? freeze(false) : capture())}
              >
                {still ? "Rescan" : "Capture face"}
              </button>
            </>
          )}
        </div>
        <p role="status">{message}</p>
        <div className="row">
          {Array.from(faces, (f, i) => (
            <button
              key={f}
              aria-label={colors[i] + " face"}
              aria-pressed={face === i}
              onClick={() => {
                pick(i);
                choose(i);
                rate([]);
                freeze(false);
                tell("");
              }}
            >
              {f}
              {state.slice(i * 9, i * 9 + 9).includes("?") ? "" : " ✓"}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2>Review stickers</h2>
        <p>Select a color, then tap a square. Percentages are estimates.</p>
        <div className="row">
          {palette.map((c, i) => (
            <button
              key={c}
              aria-label={colors[i]}
              aria-pressed={paint === i}
              style={{ background: c, color: "#101218" }}
              onClick={() => choose(i)}
            >
              {faces[i]}
            </button>
          ))}
        </div>
        <div className="paint">
          {Array.from(state.slice(start, start + 9), (c, i) => (
            <button
              key={i}
              aria-label={"Sticker " + (i + 1) + " " + c}
              style={{
                background: palette[faces.indexOf(c)],
                color: c === "?" ? "white" : "black",
              }}
              onClick={() => {
                const a = state.slice(start, start + 9).split("");
                a[i] = faces[paint];
                replace(a.join(""));
                rate(
                  info.map((r, j) => (i === j ? { ...r, confidence: -1 } : r)),
                );
              }}
            >
              {c}{" "}
              {info[i] && info[i].confidence >= 0 && info[i].confidence + "%"}
            </button>
          ))}
        </div>
        <div className="row">
          <button
            disabled={past.length === 1}
            onClick={() => {
              save(past.slice(0, -1));
              rate([]);
              tell("");
            }}
          >
            Undo
          </button>
          <button onClick={() => replace("?".repeat(9))}>Reset face</button>
          <button
            onClick={() => {
              pick((face + 1) % 6);
              choose((face + 1) % 6);
              freeze(false);
              rate([]);
              tell("");
            }}
          >
            Next face
          </button>
        </div>
        {!state.includes("?") && (
          <div className="my-5">
            <Viewer cube={state} />
            <button className="primary mt-4" onClick={confirmCube}>
              Confirm cube and validate
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
