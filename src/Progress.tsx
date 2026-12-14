import { useState } from "react";
import { Milestones } from "./LearningTools";
import { Link } from "react-router-dom";
import { useStudio } from "./store";
import { advice, analyze, empty, phases } from "./report";
import { value, average, clock, type Solve } from "./stats";
import { weakest, mastery } from "./training";
export function Coach() {
  const { history, attempts = [], done = [] } = useStudio();
  const weak = weakest(attempts);
  const [ask, choose] = useState("Trend");
  const pll = weakest(attempts.filter((a) => /PLL|perm|Ua/.test(a.name)));
  const reviewed = history
    .filter((s) => s.review)
    .map((s) => analyze(s, s.review!));
  const rotations = reviewed.filter((x) => x.turns).map((x) => x.rotations);
  const pauses = reviewed.filter((x) => x.total);
  const answers: { [key: string]: string } = {
    Trend: advice(history),
    Today: weak
      ? "Review " +
        weak.name +
        " first. Your accuracy on this case is " +
        Math.round(100 * weak.accuracy) +
        "%."
      : "Complete a trainer drill to find your weakest case.",
    PLL: pll
      ? "Lowest recorded PLL performance: " +
        pll.name +
        " · " +
        Math.round(100 * pll.accuracy) +
        "% correct."
      : "No PLL drills recorded yet.",
    Rotations: rotations.length
      ? "You averaged " +
        (rotations.reduce((a, b) => a + b) / rotations.length).toFixed(1) +
        " rotations in " +
        rotations.length +
        " annotated solves. Practise pairing at the back before rotating."
      : "Enter executed moves in Analysis to count rotations.",
    Pauses: pauses.length
      ? "Longest marked pause: " +
        Math.max(...pauses.map((p) => p.longest)).toFixed(2) +
        " s. Rehearse that transition at half speed. Video alone cannot identify the cause."
      : "Mark pause ranges in Analysis first.",
    "Next lesson":
      done.length === 24
        ? "All lessons completed. Review your least accurate drill."
        : done.length +
          " of 24 lessons completed. Continue with the first unfinished lesson.",
  };
  return (
    <section>
      <div className="row">
        <h2>Practice coach</h2>
        <select
          aria-label="Coaching topic"
          value={ask}
          onChange={(e) => choose(e.target.value)}
        >
          {Object.keys(answers).map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </div>
      <p>{answers[ask]}</p>
      <div className="row">
        <Link to="/learn">Continue learning →</Link>
        <Link to="/algorithms">
          {weak ? "Review " + weak.name : "Try a drill"} →
        </Link>
      </div>
    </section>
  );
}
function best(h: Solve[], n: number) {
  if (h.length < n) return;
  let min = Infinity;
  for (let i = 0; i <= h.length - n; i++)
    min = Math.min(min, average(h.slice(i, i + n), n)!);
  return min;
}
export function Progress() {
  const { history, attempts = [] } = useStudio();
  const [filters, set] = useState(["", "", "", ""]),
    [date, from] = useState(""),
    [metric, show] = useState(0);
  const keys = (s: Solve) => [
    s.review?.session || "Default",
    s.review?.method || "Unspecified",
    s.review?.cube || "3×3",
    s.source || "timer",
  ];
  const h = history.filter(
    (s) =>
      (!date || s.at >= new Date(date + "T00:00").getTime()) &&
      filters.every((v, i) => !v || keys(s)[i] === v),
  );
  const times = h.map(value).filter(Number.isFinite);
  const data = h
    .map((s) => {
      const r = analyze(s, s.review || empty);
      return {
        at: s.at,
        y: [
          value(s) / 1000,
          r.tps,
          r.turns?.htm,
          r.total || undefined,
          ...r.splits,
        ][metric],
      };
    })
    .filter((p) => Number.isFinite(p.y))
    .slice(0, 25)
    .reverse();
  const max = Math.max(0.001, ...data.map((p) => p.y!));
  const metrics = [
    "Time (s)",
    "HTM/s",
    "Move count (HTM)",
    "Marked pauses (s)",
    ...phases.map((f) => f + " (s)"),
  ];
  return (
    <>
      <section>
        <Milestones />
        <h2>Progress filters</h2>
        <div className="flex gap-3 flex-wrap my-4">
          <input
            aria-label="Since date"
            type="date"
            value={date}
            onChange={(e) => from(e.target.value)}
          />
          {["Session", "Method", "Cube", "Practice type"].map((k, i) => (
            <select
              key={k}
              aria-label={k}
              value={filters[i]}
              onChange={(e) =>
                set(filters.map((v, j) => (j === i ? e.target.value : v)))
              }
            >
              <option value="">All · {k}</option>
              {[...new Set(history.map((s) => keys(s)[i]))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ))}
        </div>
        <p>
          {h.length} solves · {new Set(h.map((s) => keys(s)[0])).size} sessions
          · {h.filter((s) => Date.now() - s.at < 604800000).length} in 7 days ·{" "}
          {h.filter((s) => Date.now() - s.at < 2592000000).length} in 30 days
        </p>
        <p>
          Mo3{" "}
          {clock(
            h.length >= 3
              ? h.slice(0, 3).reduce((n, s) => n + value(s), 0) / 3
              : undefined,
          )}{" "}
          s · Mean{" "}
          {clock(
            times.length
              ? times.reduce((a, b) => a + b) / times.length
              : undefined,
          )}{" "}
          s · Best {clock(times.length ? Math.min(...times) : undefined)} s
        </p>
        <div className="row">
          {[5, 12, 50, 100].map((n) => (
            <div key={n}>
              Best Ao{n}
              <br />
              <b>{clock(best(h, n))}</b>
            </div>
          ))}
        </div>
      </section>
      <section>
        <div className="row">
          <h2>Latest 25 observations</h2>
          <select
            aria-label="Trend"
            value={metric}
            onChange={(e) => show(+e.target.value)}
          >
            {metrics.map((m, i) => (
              <option value={i} key={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        {data.length ? (
          <>
            <div className="bars">
              {data.map((p) => (
                <span
                  key={p.at}
                  title={
                    new Date(p.at).toLocaleString() + " · " + p.y!.toFixed(2)
                  }
                  style={{ height: (100 * p.y!) / max + "%" }}
                />
              ))}
            </div>
            <div className="row">
              <small>Oldest {data[0].y!.toFixed(2)}</small>
              <small>Peak {max.toFixed(2)}</small>
              <small>Latest {data.at(-1)!.y!.toFixed(2)}</small>
            </div>
          </>
        ) : (
          <p>
            No measurements for these filters. Log times or add annotations.
          </p>
        )}
      </section>
      <section>
        <h2>Drill mastery · all attempts</h2>
        {!attempts.length && <p>No attempts yet.</p>}
        {[...new Set(attempts.map((a) => a.name))].map((n) => (
          <p key={n}>
            {n} · {mastery(attempts.filter((a) => a.name === n)).label}
          </p>
        ))}
      </section>
      <Coach />
    </>
  );
}
