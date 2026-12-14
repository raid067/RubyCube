import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import WorkerClass from "./worker?worker&inline";
import { apply, format, parse } from "./cube";
import { useStudio, update } from "./store";
import { clock, value } from "./stats";
import { Viewer } from "./Viewer";
import { Board } from "./Board";
export function useScramble() {
  const job = useRef<Worker | null>(null);
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  useEffect(() => () => job.current?.terminate(), []);
  function generate(onDone: (sequence: string) => void, day?: string) {
    job.current?.terminate();
    warn("");
    wait(true);
    const worker = new WorkerClass();
    job.current = worker;
    function end() {
      worker.terminate();
      if (job.current === worker) {
        job.current = null;
        wait(false);
      }
    }
    worker.onmessage = ({ data }) => {
      end();
      if (data.error) warn(data.error);
      else onDone(data.moves);
    };
    worker.onerror = () => {
      end();
      warn("Scrambler unavailable. Try again.");
    };
    worker.postMessage({ day });
  }
  return { generate, busy, error };
}
export function Daily() {
  const [params] = useSearchParams();
  const publicResult = params.get("result");
  const shared =
    /^\d{4}-\d{2}-\d{2}$/.test(params.get("day") || "") &&
    publicResult !== null &&
    /^\d{1,8}$/.test(publicResult) &&
    Number(publicResult) > 0;
  const day = shared
    ? params.get("day")!
    : new Date().toISOString().slice(0, 10);
  const [sequence, set] = useState("");
  const { generate, busy, error } = useScramble();
  const past = useStudio((s) => s.history).filter(
    (s) =>
      s.at >= Date.parse(day + "T00:00:00Z") &&
      s.at < Date.parse(day + "T00:00:00Z") + 86400000 &&
      s.sequence === sequence &&
      !!sequence,
  );
  const best = past.length ? Math.min(...past.map(value)) : Infinity;
  const [copied, confirmCopy] = useState(false);
  const link = new URL(location.href);
  link.hash = "/?day=" + day + "&result=" + Math.round(best);
  return (
    <section className="stack">
      <h2>Daily challenge</h2>
      <Board key={day} day={day} best={best} />
      {shared && (
        <p>
          Shared practice result · {clock(Number(publicResult))} s. Try the same
          scramble to compare.
        </p>
      )}
      <p>{day} UTC · Everyone gets the same scramble today.</p>
      {!sequence ? (
        <button disabled={busy} onClick={() => generate(set, day)}>
          {busy ? "Generating…" : "Reveal scramble"}
        </button>
      ) : (
        <>
          <p className="notation">{sequence}</p>
          <Viewer cube={apply(sequence)} />
          <div className="row">
            <Link
              className="primary"
              to="/timer"
              onClick={() => update({ sequence })}
            >
              Time this challenge
            </Link>
            <Share sequence={sequence} />
          </div>
          {Number.isFinite(best) && (
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link.href);
                  confirmCopy(true);
                } catch {
                  confirmCopy(false);
                }
              }}
            >
              {copied ? "Result copied" : "Copy best result link"}
            </button>
          )}
          <small>
            {past.length} attempts on this device · Best{" "}
            {clock(past.length ? Math.min(...past.map(value)) : undefined)}
          </small>
        </>
      )}
      {error && <div role="alert">{error}</div>}
    </section>
  );
}
export function Share({
  sequence,
  solve = false,
}: {
  sequence: string;
  solve?: boolean;
}) {
  const [copied, set] = useState(false);
  const url = new URL(location.href);
  url.hash =
    (solve ? "/solve" : "/cube-lab") +
    "?scramble=" +
    encodeURIComponent(format(sequence));
  return (
    <div className="flex gap-2 flex-wrap">
      <a className="btn" href={url.href}>
        Open {solve ? "solve" : "scramble"} link
      </a>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url.href);
            set(true);
          } catch {
            set(false);
          }
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}
export function importSequence(search: string) {
  const value = new URLSearchParams(search).get("scramble");
  if (value === null || value.length > 2000) return undefined;
  try {
    parse(value);
    return format(value);
  } catch {
    return undefined;
  }
}
export function TimesExport() {
  const h = useStudio((s) => s.history);
  const fields = (cell: string | number) =>
    '"' +
    String(cell)
      .replace(/^[=+@\-\t\r\n]/, "'$&")
      .replace(/"/g, '""') +
    '"';
  const csv = [
    "date,seconds,penalty,session,scramble",
    ...h.map((s) =>
      [
        new Date(s.at).toISOString(),
        s.ms / 1000,
        s.penalty,
        s.review?.session || "Default",
        s.sequence,
      ]
        .map(fields)
        .join(","),
    ),
  ].join("\r\n");
  return (
    <a
      className="btn"
      download="rubycube-times.csv"
      href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
    >
      Export times CSV
    </a>
  );
}
