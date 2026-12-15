import { CrossPractice } from "./CrossPractice";
import { MethodNotes } from "./MethodNotes";
import { CasePreference, Roadmap, Grips } from "./LearningTools";
import { AlgorithmDetails } from "./AlgorithmDetails";
import { Link, useSearchParams } from "react-router-dom";
import { TopPractice } from "./TopPractice";
import { useState, useEffect, useRef } from "react";
import { apply, invert, parse, format } from "./cube";
import { lessons } from "./lessons";
import { Viewer } from "./Viewer";
import { useStudio, update } from "./store";
import { library, mastery } from "./training";
import { clock } from "./stats";
import { Scene } from "./LazyScene";
function Demo({ moves }: { moves: string }) {
  const [index, step] = useState(0),
    [playing, play] = useState(false),
    [flat, toggle] = useState(false);
  const all = parse(moves),
    state = apply(all.slice(0, index).join(" "), apply(invert(moves)));
  useEffect(() => {
    if (!playing) return;
    if (index === all.length) {
      play(false);
      return;
    }
    const id = setTimeout(() => step((i) => i + 1), 1100);
    return () => clearTimeout(id);
  }, [index, playing]);
  const prev = all[index - 1] || "";
  return (
    <div>
      {flat ? (
        <Viewer cube={state} />
      ) : (
        <Scene
          state={state}
          transition={/^[URFDLB]/.test(prev) ? prev : ""}
          next={all[index] || ""}
          reset={0}
          fallback={() => toggle(true)}
        />
      )}
      <p className="notation">
        {all.map((m, i) => (
          <span style={{ color: index === i ? "#ff728b" : undefined }} key={i}>
            {m}{" "}
          </span>
        ))}
      </p>
      <div className="row">
        <button onClick={() => toggle(!flat)}>{flat ? "3D" : "Net"}</button>
        <button
          onClick={() => {
            step(0);
            play(false);
          }}
        >
          Reset
        </button>
        <button
          onClick={() => {
            if (index === all.length) step(0);
            play(!playing);
          }}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          disabled={index === all.length}
          onClick={() => {
            play(false);
            step(index + 1);
          }}
        >
          Next
        </button>
      </div>
    </div>
  );
}
export function Learn() {
  const [params, setParams] = useSearchParams();
  const mode = params.get("practice");
  const practice = (panel?: string) =>
    setParams(panel ? { practice: panel } : {});
  const yellow = useStudio((s) => s.yellowTop);
  return (
    <>
      <div className="lessonModes">
        <button aria-pressed={!mode} onClick={() => practice()}>
          Lessons
        </button>
        <button aria-pressed={mode === "top"} onClick={() => practice("top")}>
          {yellow ? "Yellow" : "White"} top drills
        </button>
        <button
          aria-pressed={mode === "cross"}
          onClick={() => practice("cross")}
        >
          CFOP cross
        </button>
        <button
          aria-pressed={mode === "roadmap"}
          onClick={() => practice("roadmap")}
        >
          Roadmap
        </button>
        <button
          aria-pressed={mode === "grips"}
          onClick={() => practice("grips")}
        >
          Finger tricks
        </button>
      </div>
      {mode === "roadmap" ? (
        <Roadmap />
      ) : mode === "grips" ? (
        <Grips />
      ) : mode === "cross" ? (
        <CrossPractice />
      ) : mode === "top" ? (
        <TopPractice />
      ) : (
        <LessonList />
      )}
    </>
  );
}
function LessonList() {
  const [query, setQuery] = useSearchParams();
  const requested = Number(query.get("lesson"));
  const valid =
    requested >= 1 &&
    requested <= lessons.length &&
    Number.isInteger(requested);
  const done = useStudio((s) => s.done) || [];
  const [i, select] = useState(() =>
      Math.max(
        0,
        lessons.findIndex((_, i) => !done.includes(i)),
      ),
    ),
    [answer, choose] = useState("");
  const active = valid ? requested - 1 : i;
  const [title, body, moves, exercise, mistake, quiz, correct, wrong] =
    lessons[active];
  return (
    <>
      <div className="row">
        <select
          aria-label="Lesson"
          value={active}
          onChange={(e) => {
            select(+e.target.value);
            setQuery({});
            choose("");
          }}
        >
          {lessons.map(([t], j) => (
            <option key={t} value={j}>
              {done.includes(j) ? "✓ " : ""}
              {j + 1}. {t}
            </option>
          ))}
        </select>
        <small>{done.length} / 24 completed</small>
      </div>
      <nav aria-label="Solving methods" className="method-links">
        {lessons.flatMap(([title], n) =>
          ["CFOP", "Roux", "ZZ"].includes(title)
            ? [
                <Link
                  className="btn"
                  key={title}
                  to={"/learn?lesson=" + (n + 1)}
                  onClick={() => choose("")}
                >
                  {title}
                </Link>,
              ]
            : [],
        )}
      </nav>
      <div className="split">
        <section>
          <div className="eyebrow">
            {active < 10
              ? "Beginner"
              : active < 21
                ? "Intermediate"
                : "Advanced"}{" "}
            · {active < 10 ? 4 : 7} min
          </div>
          <h2 className="mt-3">{title}</h2>
          <p>{body}</p>
          <MethodNotes lesson={active} />
          <h2>Try it</h2>
          <p>{exercise}</p>
          <p>Watch out for this mistake — {mistake}</p>
          <h2>{quiz}</h2>
          <div className="flex gap-2 flex-wrap my-4">
            {(active % 2 ? [wrong, correct] : [correct, wrong]).map((a) => (
              <button
                key={a}
                onClick={() => {
                  choose(a);
                  if (a === correct && !done.includes(active))
                    update({ done: [...done, active] });
                }}
              >
                {a}
              </button>
            ))}
          </div>
          <span role="status">
            {answer &&
              (answer === correct
                ? "Correct. Lesson complete."
                : "Try again after watching the moves.")}
          </span>
          {done.includes(active) && active < 23 && (
            <button
              className="primary mt-4"
              onClick={() => {
                select(active + 1);
                setQuery({});
                choose("");
              }}
            >
              Next lesson
            </button>
          )}
        </section>
        <section>
          <h2>Demonstration</h2>
          <small>
            Start from the inverse setup and play through to solved.
          </small>
          <Demo key={active} moves={moves} />
        </section>
      </div>
    </>
  );
}
export function Trainer() {
  const {
    attempts = [],
    custom = [],
    preferred = {},
    known = [],
  } = useStudio();
  const [group, pick] = useState("2-look OLL"),
    [name, select] = useState(""),
    [draft, text] = useState(""),
    [error, warn] = useState("");
  const options = [...library, ...custom],
    list = options.filter((c) => c.group === group);
  const original = list.find((c) => c.name === name) || list[0];
  const algo = original && {
    ...original,
    moves: preferred[original.name] || original.moves,
  };
  const [phase, set] = useState<"idle" | "recognize" | "execute" | "score">(
    "idle",
  );
  const start = useRef(0),
    rec = useRef(0),
    execution = useRef(0);
  const recent = attempts.filter((x) => x.name === algo?.name),
    stats = mastery(recent);
  function score(ok: boolean) {
    update({
      attempts: [
        {
          name: algo.name,
          at: Date.now(),
          ok,
          recognition: rec.current,
          execution: execution.current,
        },
        ...attempts,
      ],
    });
    set("idle");
  }
  function due() {
    const sorted = list
      .map((x) => ({
        name: x.name,
        ...mastery(attempts.filter((a) => a.name === x.name)),
      }))
      .sort((a, b) => {
        const priority = (c: typeof a) => {
          if (c.due > Date.now()) return 3;
          const latest = attempts.find((entry) => entry.name === c.name);
          return latest && !latest.ok
            ? 0
            : latest || known.includes(c.name)
              ? 1
              : 2;
        };
        return priority(a) - priority(b) || a.due - b.due;
      });
    select(sorted[0].name);
  }
  return (
    <>
      <div className="row">
        <select
          disabled={phase !== "idle"}
          aria-label="Set"
          value={group}
          onChange={(e) => {
            pick(e.target.value);
            select("");
          }}
        >
          {Array.from(new Set([...options.map((c) => c.group), "Custom"])).map(
            (g) => (
              <option key={g}>{g}</option>
            ),
          )}
        </select>
        {algo && phase === "idle" && (
          <>
            <select
              aria-label="Case"
              value={algo.name}
              onChange={(e) => select(e.target.value)}
            >
              {list.map((c) => (
                <option key={c.name} value={c.name}>
                  {known.includes(c.name) ? "✓ " : ""}
                  {c.name}
                </option>
              ))}
            </select>
            <button onClick={due}>Next review</button>
          </>
        )}
      </div>
      {group === "Custom" && phase === "idle" && (
        <section>
          <input
            className="w-full"
            aria-label="Custom moves"
            maxLength={500}
            placeholder="Enter moves"
            value={draft}
            onChange={(e) => text(e.target.value)}
          />
          <button
            className="mt-3"
            onClick={() => {
              try {
                const moves = format(draft);
                if (!moves) throw Error("Enter at least one turn");
                const name = "Custom " + (custom.length + 1);
                update({ custom: [...custom, { name, moves, group }] });
                select(name);
                text("");
                warn("");
              } catch (e) {
                warn((e as Error).message);
              }
            }}
          >
            Add case
          </button>
          <div role="alert">{error}</div>
        </section>
      )}
      {algo && (
        <div className="split">
          <section>
            {phase === "idle" ? (
              <>
                <h2>{algo.name}</h2>
                <CasePreference key={algo.name} algo={original} />
                <Demo key={algo.name + algo.moves} moves={algo.moves} />
                <AlgorithmDetails
                  key={algo.name + algo.moves + "-details"}
                  moves={algo.moves}
                />
              </>
            ) : (
              <Viewer cube={apply(invert(algo.moves))} />
            )}
          </section>
          <section className="stack">
            <h2>
              {stats.label} · {recent.length} attempts
            </h2>
            <small>
              {recent.length
                ? Math.round(stats.accuracy * 100) +
                  "% accuracy · " +
                  clock(stats.mean || undefined) +
                  " s mean · " +
                  clock(stats.best) +
                  " s best"
                : "Start a drill to measure recognition and execution."}
            </small>
            {recent.length > 0 && (
              <small>
                Last recognition {clock(recent[0].recognition)} s · Execution{" "}
                {clock(recent[0].execution)} s · Review{" "}
                {new Date(stats.due).toLocaleString()}
              </small>
            )}
            {phase === "idle" ? (
              <>
                <p>
                  {group.includes("PLL")
                    ? "Compare matching side bars and headlights."
                    : "Check the top pattern and the side colors of each corner."}{" "}
                  Plan the first grip before turning. Use alternating fingers
                  for repeated U turns.
                </p>
                <p>
                  Set up your cube with the inverse below. Start when ready,
                  then mark recognition and completion.
                </p>
                <div className="notation">{invert(algo.moves)}</div>
                <button
                  className="primary"
                  onClick={() => {
                    start.current = performance.now();
                    set("recognize");
                  }}
                >
                  Start drill
                </button>
              </>
            ) : phase === "recognize" ? (
              <button
                className="primary"
                onClick={() => {
                  rec.current = performance.now() - start.current;
                  start.current = performance.now();
                  set("execute");
                }}
              >
                Recognized · start turning
              </button>
            ) : phase === "execute" ? (
              <button
                className="primary"
                onClick={() => {
                  execution.current = performance.now() - start.current;
                  set("score");
                }}
              >
                Stop execution
              </button>
            ) : (
              <>
                <p>{clock(execution.current)} s · Did you solve the case?</p>
                <button onClick={() => score(true)}>Correct</button>
                <button onClick={() => score(false)}>Missed</button>
              </>
            )}
            {phase !== "idle" && (
              <button onClick={() => set("idle")}>Cancel</button>
            )}
          </section>
        </div>
      )}
    </>
  );
}
