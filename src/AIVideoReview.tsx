import { useEffect, useRef, useState } from "react";
import type { VideoReview } from "./videoMetrics";
import type { Solve } from "./stats";
import { useStudio } from "./store";

export function AIVideoReview({
  solve,
  url,
  seek,
}: {
  solve: Solve;
  url: string;
  seek: (seconds: number) => void;
}) {
  const [review, set] = useState<VideoReview | undefined>(solve.videoReview);
  const [progress, tick] = useState<number | null>(null);
  const [message, say] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), [url]);
  async function run() {
    const job = new AbortController();
    controller.current = job;
    say("");
    tick(0);
    try {
      const { analyzeVideo } = await import("./videoAI");
      const next = await analyzeVideo(url, solve.ms / 1000, job.signal, tick);
      job.signal.throwIfAborted();
      set(next);
      say("Review complete.");
    } catch (e) {
      if (job.signal.aborted) {
        say("Analysis canceled.");
        return;
      }
      say(e instanceof Error ? e.message : "AI video review could not start.");
    } finally {
      if (controller.current === job) {
        controller.current = null;
        tick(null);
      }
    }
  }
  function save(result?: VideoReview) {
    useStudio.setState(({ history }) => ({
      history: history.map((s) =>
        s.at === solve.at ? { ...s, videoReview: result } : s,
      ),
    }));
    set(result);
    say(result ? "Video summary saved." : "Video summary removed.");
  }
  const time = (n: number) => n.toFixed(1) + " s";
  const intervals = (title: string, ranges: VideoReview["pauses"]) => (
    <div>
      <h3>{title}</h3>
      {ranges.length ? (
        <ul>
          {ranges.slice(0, 12).map((range) => (
            <li key={range.start}>
              <button disabled={!url} onClick={() => seek(range.start)}>
                {time(range.start)} to {time(range.end)}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>None detected.</p>
      )}
    </div>
  );
  return (
    <div className="stack">
      <h3>AI video review</h3>
      <p>
        Track hands on this device. Keep both hands and the cube in view.
        Results describe visible motion and tracking gaps. Confirm cube turns
        and CFOP splits manually.
      </p>
      {url && (
        <div className="flex flex-wrap gap-2">
          <button
            className="primary"
            disabled={progress !== null}
            onClick={run}
          >
            Analyze with AI
          </button>
          {progress !== null && (
            <button onClick={() => controller.current?.abort()}>
              Cancel AI review
            </button>
          )}
        </div>
      )}
      {progress !== null && (
        <progress
          max={100}
          value={progress}
          aria-label="AI video review progress"
        />
      )}
      <span role="status">{message}</span>
      {review && (
        <div className="stack">
          <p>
            Hands visible in {Math.round(review.coverage * 100)}% of{" "}
            {review.samples} sampled frames over {time(review.duration)}.
          </p>
          {review.coverage < 0.45 && (
            <p>
              Tracking was limited. Reframe the cube and both hands for a
              clearer review.
            </p>
          )}
          {review.firstActivity !== null && review.lastActivity !== null && (
            <p>
              Visible hand activity began near {time(review.firstActivity)} and
              last appeared near {time(review.lastActivity)}.
            </p>
          )}
          {intervals("Possible pauses", review.pauses)}
          {intervals("Tracking gaps", review.gaps)}
          <div className="row">
            <button onClick={() => save(review)}>Save video summary</button>
            {solve.videoReview && (
              <button onClick={() => save()}>Remove video summary</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
