import {
  calibrate,
  readPixels,
  samplingGrid,
  turnTracker,
  type Point,
  type TimedTurn,
} from "./turnTracking";
export async function scanTurns(
  url: string,
  start: number,
  seconds: number,
  initial: string,
  corners: Point[],
  reference: ImageData,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  const grid = samplingGrid(corners),
    classify = calibrate(initial, readPixels(reference, grid)),
    tracker = turnTracker(initial);
  const video = document.createElement("video"),
    canvas = document.createElement("canvas");
  canvas.width = reference.width;
  canvas.height = reference.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const turns: TimedTurn[] = [],
    gaps: { start: number; end: number }[] = [];
  let unclear: number | undefined;
  video.muted = true;
  video.playsInline = true;
  async function wait(event: string, change: () => void) {
    await new Promise<void>((resolve, reject) => {
      function finish(error?: Error) {
        clearTimeout(timer);
        video.removeEventListener(event, ok);
        video.removeEventListener("error", fail);
        signal.removeEventListener("abort", fail);
        error ? reject(error) : resolve();
      }
      const ok = () => finish(),
        fail = () => finish(Error("Clip playback interrupted."));
      const timer = setTimeout(fail, 12000);
      video.addEventListener(event, ok, { once: true });
      video.addEventListener("error", fail, { once: true });
      signal.addEventListener("abort", fail, { once: true });
      if (signal.aborted) fail();
      else change();
    });
  }
  try {
    await wait("loadeddata", () => {
      video.src = url;
    });
    if (start > 0.001)
      await wait("seeked", () => {
        video.currentTime = start;
      });
    const end = Math.min(
      start + seconds,
      start + 180,
      Number.isFinite(video.duration) ? video.duration : Infinity,
    );
    if (end <= start)
      throw Error("Choose a starting frame before the end of the clip.");
    video.playbackRate = 0.75;
    await video.play();
    let last = -1,
      lastWall = performance.now();
    function closeGap(t: number) {
      if (unclear !== undefined && t - unclear >= 0.25)
        gaps.push({ start: unclear, end: t });
      unclear = undefined;
    }
    await new Promise<void>((resolve, reject) => {
      let frame = 0,
        timeout = 0,
        finished = false;
      function finish(err?: Error) {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        clearInterval(watch);
        if (frame) video.cancelVideoFrameCallback?.(frame);
        video.removeEventListener("ended", done);
        signal.removeEventListener("abort", abort);
        err ? reject(err) : resolve();
      }
      const abort = () => finish(Error("Tracking canceled.")),
        done = () => finish();
      const watch = setInterval(() => {
        if (video.error || performance.now() - lastWall > 8000)
          finish(Error("No decoded frames received. Try an MP4 or WebM clip."));
      }, 500);
      function sample(at: number) {
        if (finished) return;
        if (at >= end || video.ended) {
          finish();
          return;
        }
        if (at >= start && at - last >= 0.025) {
          last = at;
          lastWall = performance.now();
          try {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const { turn, clear } = tracker.observe(
              classify(
                readPixels(
                  ctx.getImageData(0, 0, canvas.width, canvas.height),
                  grid,
                ),
              ),
              Math.round((at - start) * 1000),
            );
            if (turn) turns.push(turn);
            if (clear) closeGap(at);
            else unclear ??= at;
            progress(Math.floor((100 * (at - start)) / (end - start)));
          } catch (e) {
            finish(e as Error);
            return;
          }
        }
        schedule();
      }
      function schedule() {
        if (typeof video.requestVideoFrameCallback === "function")
          frame = video.requestVideoFrameCallback((_, meta) =>
            sample(meta.mediaTime),
          );
        else timeout = window.setTimeout(() => sample(video.currentTime), 40);
      }
      video.addEventListener("ended", done);
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) abort();
      else schedule();
    });
    closeGap(Math.min(video.currentTime, end));
    return { turns, gaps };
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
}
