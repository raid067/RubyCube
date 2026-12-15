import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { summarizeHands, type HandSample } from "./videoMetrics";

function waitFor(
  video: HTMLVideoElement,
  event: string,
  signal: AbortSignal,
  change: () => void,
) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    function cleanup() {
      clearTimeout(timeout);
      video.removeEventListener(event, done);
      video.removeEventListener("error", fail);
      signal.removeEventListener("abort", abort);
    }
    function done() {
      cleanup();
      resolve();
    }
    function fail() {
      cleanup();
      reject(Error("The browser could not read this part of the video."));
    }
    function abort() {
      cleanup();
      reject(signal.reason);
    }
    const timeout = window.setTimeout(fail, 4000);
    video.addEventListener(event, done, { once: true });
    video.addEventListener("error", fail, { once: true });
    signal.addEventListener("abort", abort, { once: true });
    try {
      change();
    } catch {
      fail();
    }
  });
}

export async function analyzeVideo(
  url: string,
  expected: number,
  signal: AbortSignal,
  progress: (percent: number) => void,
) {
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  let model: HandLandmarker | undefined;
  try {
    await waitFor(video, "loadeddata", signal, () => {
      video.src = url;
    });
    const length = Number.isFinite(video.duration) ? video.duration : expected;
    if (!Number.isFinite(length) || length < 0.35)
      throw Error("Choose a clip at least half a second long.");
    const duration = Math.min(180, length);
    const root = new URL("./", location.href);
    const fileset = await FilesetResolver.forVisionTasks(
      new URL("vision-wasm", root).href,
    );
    signal.throwIfAborted();
    model = await HandLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: new URL("models/hand_landmarker.task", root).href,
        delegate: "CPU",
      },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
    });
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      360 / Math.max(video.videoWidth, video.videoHeight),
    );
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw Error("Canvas is unavailable in this browser.");
    const samples: HandSample[] = [];
    const step = Math.max(0.125, duration / 360);
    video.playbackRate = 2;
    await video.play();
    let last = -step,
      lastPercent = -1;
    while (!video.ended && video.currentTime < duration) {
      signal.throwIfAborted();
      const time = video.currentTime;
      if (time - last >= step) {
        last = time;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const detected = model.detectForVideo(canvas, time * 1000);
        const hands: HandSample["hands"] = {};
        detected.landmarks.forEach((points, index) => {
          const label = detected.handedness[index]?.[0]?.categoryName;
          if (label && points.length === 21)
            hands[label] = points.map((p) => ({
              x: (p.x * canvas.width) / canvas.height,
              y: p.y,
            }));
        });
        samples.push({ at: time, hands });
        const percent = Math.min(99, Math.round((100 * time) / duration));
        if (percent !== lastPercent) {
          progress(percent);
          lastPercent = percent;
        }
      }
      if (video.paused || video.error)
        throw Error("Video playback stopped before the review finished.");
      const untilSample =
        ((last + step - video.currentTime) * 1000) / video.playbackRate;
      await new Promise((resolve) =>
        setTimeout(resolve, Math.max(12, Math.min(120, untilSample))),
      );
    }
    if (!samples.length)
      throw Error("The clip ended before the model could sample it.");
    signal.throwIfAborted();
    return summarizeHands(samples, duration);
  } finally {
    model?.close();
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
}
