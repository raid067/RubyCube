import { useState } from "react";
import { apply, invert, parse } from "./cube";
import { useOrientation } from "./orientation";
import { drills, setup, goal } from "./drills";
import { Scene } from "./LazyScene";
import { Viewer } from "./Viewer";
import { useStudio, update } from "./store";
import { RotateCcw, Undo2, ChevronRight } from "lucide-react";
export function TopPractice() {
  const [i, pick] = useState(0),
    [moves, set] = useState<string[]>([]),
    [hint, reveal] = useState(true),
    [flat, toggle] = useState(false),
    [turn, animate] = useState("");
  const { palette, colors, yellow } = useOrientation();
  const completed = useStudio((s) => s.drills) || [];
  const [name, algorithm, clue] = drills[i];
  const recipe = parse(algorithm),
    state = apply(moves.join(" "), setup(i)),
    win = goal(state, i);
  const aligned = moves.every((m, k) => recipe[k] === m);
  const next = aligned && !win ? recipe[moves.length] : undefined;
  function reset(n = i) {
    set([]);
    animate("");
    pick(n);
  }
  function move(m: string) {
    const path = [...moves, m];
    set(path);
    animate(m);
    if (goal(apply(m, state), i) && !completed.includes(i))
      update({ drills: [...completed, i] });
  }
  return (
    <>
      <div className="row">
        <div className="eyebrow">{completed.length} / 6 practiced</div>
        <button onClick={() => reveal(!hint)}>
          {hint ? "Hide hints" : "Show hints"}
        </button>
      </div>
      <div className="cases">
        {drills.map(([title], n) => (
          <button key={title} aria-pressed={i === n} onClick={() => reset(n)}>
            <span className="pattern" aria-hidden>
              {Array.from(setup(n).slice(0, 9), (c, j) => (
                <i
                  key={j}
                  style={{ background: c === "U" ? palette[0] : "#454b5a" }}
                />
              ))}
            </span>
            {title}
            {completed.includes(n) ? " ✓" : ""}
          </button>
        ))}
      </div>
      <div className="split">
        <section>
          <div className="row">
            <h2>{name}</h2>
            <button
              onClick={() => {
                animate("");
                toggle(!flat);
              }}
            >
              {flat ? "3D view" : "2D net"}
            </button>
          </div>
          {flat ? (
            <Viewer cube={state} />
          ) : (
            <Scene
              key={i}
              state={state}
              next={hint ? next || "" : ""}
              transition={turn}
              reset={0}
              fallback={() => toggle(true)}
            />
          )}
          <small>
            {yellow ? "Yellow" : "White"} up · Green front · {colors[1]} right
          </small>
          {hint && next && (
            <div className="mobileTip">
              Next · {next}{" "}
              {next.endsWith("2")
                ? "half turn"
                : next.endsWith("'")
                  ? "counterclockwise"
                  : "clockwise"}
            </div>
          )}
          <div className="moves">
            {["R", "R'", "R2", "U", "U'", "U2", "F", "F'", "F2"].map((m) => (
              <button
                disabled={win || moves.length >= 60}
                className={hint && next === m ? "primary" : ""}
                key={m}
                onClick={() => move(m)}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="row">
            <button
              disabled={!moves.length}
              onClick={() => {
                animate(invert(moves.at(-1)!));
                set(moves.slice(0, -1));
              }}
            >
              <Undo2 /> Undo
            </button>
            <button onClick={() => reset()}>
              <RotateCcw /> Reset
            </button>
          </div>
        </section>
        <section>
          <div className="eyebrow">{i < 3 ? "01 · Edges" : "02 · Corners"}</div>
          <h2 className="mt-3">
            {i < 3
              ? "Make the " + colors[0] + " cross"
              : "Finish the " + colors[0] + " face"}
          </h2>
          <p>
            Keep the bottom two layers solved. Use the turn buttons below the
            cube or follow the guided moves.
          </p>
          {hint && !win && (
            <>
              <p>{clue}</p>
              <div className="notation">
                {recipe.map((m, k) => (
                  <span
                    key={k}
                    style={{
                      color:
                        aligned && k === moves.length
                          ? palette[0]
                          : aligned && k < moves.length
                            ? "#80dfa5"
                            : undefined,
                    }}
                  >
                    {m}{" "}
                  </span>
                ))}
              </div>
            </>
          )}
          <p role="status">
            {win
              ? "Complete! The lower two layers are intact."
              : moves.length >= 60
                ? "Move limit reached. Undo or reset."
                : hint && !aligned
                  ? "You left the suggested sequence. Try your own solution or undo to rejoin."
                  : hint && next
                    ? "Next turn · " +
                      next +
                      " — turn the " +
                      { U: "top", R: "right", F: "front" }[next[0]] +
                      " face " +
                      (next.endsWith("2")
                        ? "half a turn"
                        : next.endsWith("'")
                          ? "counterclockwise"
                          : "clockwise") +
                      " as you look directly at it."
                    : moves.length + " turns"}
          </p>
          {win ? (
            <button
              className="primary"
              onClick={() => reset((i + 1) % drills.length)}
            >
              Next case <ChevronRight />
            </button>
          ) : (
            hint &&
            next && (
              <button className="primary" onClick={() => move(next)}>
                Play {next} <ChevronRight />
              </button>
            )
          )}
          <details className="mt-5">
            <summary>Set up a real cube</summary>
            <p>
              Start solved with {colors[0]} on top and green facing you. Apply
              these moves to recreate the case.
            </p>
            <div className="notation">{invert(algorithm)}</div>
          </details>
          {moves.length > 0 && <p>Your moves · {moves.join(" ")}</p>}
        </section>
      </div>
    </>
  );
}
