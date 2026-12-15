import { passRecording } from "./recordedClip";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStudio, update } from "./store";
import { clock } from "./stats";
import { scramble } from "./cube";
export function Record() {
  const [phase, set] = useState<
    "ready" | "waiting" | "recording" | "paused" | "ending" | "review"
  >("ready");
  const [camera, video] = useState(false),
    [mic, audio] = useState(false),
    [ms, time] = useState(0),
    [clip, url] = useState(""),
    [name, rename] = useState("RubyCube solve"),
    [notes, note] = useState(""),
    [tags, tag] = useState(""),
    [error, warn] = useState("");
  const [facing, setFacing] = useState("environment");
  const clipBlob = useRef<Blob | undefined>(undefined);
  const el = useRef<HTMLVideoElement>(null),
    rec = useRef<MediaRecorder | null>(null),
    base = useRef(0),
    since = useRef(0);
  const [bytes, sizeHint] = useState(0);
  const extension = useRef(".webm");
  const sequence = useStudio((s) => s.sequence),
    navigate = useNavigate();
  const active = phase === "recording" || phase === "paused";
  function release() {
    rec.current?.stream.getTracks().forEach((t) => t.stop());
    rec.current = null;
  }
  useEffect(
    () => () => {
      if (rec.current) {
        rec.current.onstop = null;
        rec.current.ondataavailable = null;
        release();
      }
    },
    [],
  );
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip);
    },
    [clip],
  );
  useEffect(() => {
    if (phase === "recording") {
      const id = setInterval(
        () => time(base.current + performance.now() - since.current),
        32,
      );
      return () => clearInterval(id);
    }
  }, [phase]);
  async function start() {
    warn("");
    set("waiting");
    sizeHint(0);
    base.current = 0;
    time(0);
    let media: MediaStream | undefined;
    try {
      if (camera) {
        media = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 },
          },
          audio: mic,
        });
        if (!el.current) {
          media.getTracks().forEach((t) => t.stop());
          return;
        }
        el.current.srcObject = media;
        el.current.muted = true;
        el.current
          .play()
          .catch(() => warn("Preview paused. Tap the video to resume."));
        const recorder = new MediaRecorder(media, {
          mimeType: [
            "video/webm;codecs=vp8,opus",
            "video/webm;codecs=vp8",
            "video/mp4",
          ].find(
            (type) =>
              MediaRecorder.isTypeSupported(type) &&
              (!type.includes("opus") || mic),
          ),
          videoBitsPerSecond: 1800000,
        });
        rec.current = recorder;
        const chunks: Blob[] = [];
        let size = 0,
          failed = false;
        recorder.ondataavailable = (e) => {
          size += e.data.size;
          sizeHint(size);
          if (size > 150 * 1024 * 1024) {
            failed = true;
            if (recorder.state !== "inactive") recorder.stop();
            return;
          }
          if (e.data.size) chunks.push(e.data);
        };
        recorder.onerror = () => {
          failed = true;
        };
        recorder.onstop = () => {
          extension.current = recorder.mimeType.includes("mp4")
            ? ".mp4"
            : ".webm";
          if (failed || !chunks.length)
            warn(
              "No playable clip received. Try a longer recording under 150 MB. You can still save the timer result.",
            );
          else {
            const recording = new Blob(chunks, { type: recorder.mimeType });
            clipBlob.current = recording;
            url(URL.createObjectURL(recording));
          }
          if (failed) time(base.current + performance.now() - since.current);
          release();
          set("review");
        };
        recorder.start(500);
      }
      since.current = performance.now();
      set("recording");
    } catch {
      media?.getTracks().forEach((t) => t.stop());
      release();
      warn(
        "Recording unavailable. Check camera permissions or switch to timer only.",
      );
      set("ready");
    }
  }
  function pause() {
    if (phase === "paused") {
      rec.current?.resume();
      since.current = performance.now();
      set("recording");
    } else {
      rec.current?.pause();
      base.current += performance.now() - since.current;
      time(base.current);
      set("paused");
    }
  }
  function finish() {
    if (phase === "recording")
      time(base.current + performance.now() - since.current);
    if (rec.current) {
      set("ending");
      rec.current.stop();
    } else set("review");
  }
  function clear() {
    clipBlob.current = undefined;
    url("");
    set("ready");
    time(0);
    warn("");
  }
  function save() {
    const at = Date.now();
    if (clipBlob.current) passRecording(at, clipBlob.current);
    const { history } = useStudio.getState();
    update({
      history: [
        {
          at,
          ms: Math.max(1, Math.round(ms)),
          sequence,
          penalty: "OK",
          name,
          notes,
          tags,
          source: camera ? "camera" : "timer",
        },
        ...history,
      ],
      sequence: scramble(),
    });
    navigate("/analysis");
  }
  return (
    <section>
      <div className="eyebrow" role="status">
        {phase === "recording" ? "● Recording" : phase}
      </div>
      <p className="notation">{sequence}</p>
      <video
        className="preview"
        ref={el}
        autoPlay
        muted
        playsInline
        onClick={() => el.current?.play()}
        hidden={!active || !camera}
      />
      {clip && <video className="preview" controls src={clip} playsInline />}
      {active && camera && (
        <small>
          {bytes > 0
            ? Math.ceil(bytes / 1024) + " KB captured"
            : "Waiting for first encoded frame…"}
        </small>
      )}
      <h1 className="my-6">{clock(ms)} s</h1>
      {phase === "ready" && (
        <>
          <div className="row">
            <label>
              <input
                type="checkbox"
                checked={camera}
                onChange={() => video(!camera)}
              />{" "}
              Record camera
            </label>
            {camera && (
              <label>
                Camera{" "}
                <select
                  value={facing}
                  onChange={(e) => setFacing(e.target.value)}
                >
                  <option value="environment">Rear camera</option>
                  <option value="user">Front camera or webcam</option>
                </select>
              </label>
            )}
            {camera && (
              <label>
                <input
                  type="checkbox"
                  checked={mic}
                  onChange={() => audio(!mic)}
                />{" "}
                Include microphone
              </label>
            )}
          </div>
          <p>
            Short clips may finish before the camera encoder is ready. Only
            record with everyone's consent. Your clip carries into Analysis and
            stays in memory until you leave the review. Download it to keep a
            copy.
          </p>
          {camera && (
            <p>
              For turn tracking, hold the scrambled cube still briefly with its
              top, front and right faces visible before the first turn.
            </p>
          )}
          <button className="primary" onClick={start}>
            {camera ? "Allow and start recording" : "Start timer only"}
          </button>
        </>
      )}
      {active && (
        <div className="row">
          <button onClick={pause}>
            {phase === "paused" ? "Resume" : "Pause"}
          </button>
          <button className="primary" onClick={finish}>
            Stop
          </button>
        </div>
      )}
      {phase === "review" && (
        <div className="stack">
          <input
            aria-label="Solve name"
            maxLength={80}
            value={name}
            onChange={(e) => rename(e.target.value)}
          />
          <input
            aria-label="Tags"
            placeholder="Tags"
            value={tags}
            onChange={(e) => tag(e.target.value)}
          />
          <textarea
            aria-label="Notes"
            placeholder="Notes"
            value={notes}
            onChange={(e) => note(e.target.value)}
          />
          {clip && (
            <>
              <a
                className="btn"
                href={clip}
                download={name + extension.current}
              >
                Export video
              </a>
              <button
                onClick={() => {
                  clipBlob.current = undefined;
                  url("");
                }}
              >
                Delete clip
              </button>
            </>
          )}
          <div className="row">
            <button onClick={clear}>Discard and reset</button>
            <button
              onClick={() => {
                clear();
                start();
              }}
            >
              Restart
            </button>
            <button className="primary" onClick={save}>
              Save time and review
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
