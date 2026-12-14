import { Viewer } from "./Viewer";
import { useScramble } from "./PracticeTools";
import { empty, phases } from "./report";
import { useEffect, useRef, useState } from "react";
import { clock, value, type Solve } from "./stats";
import { useStudio, update } from "./store";
import { scramble, apply } from "./cube";
export function Timer() {
  const { generate, busy, error } = useScramble();
  const {
    history,
    sequence,
    inspection,
    cfopSplits,
    timerFocus,
    session = "Default",
  } = useStudio();
  const [tags, tag] = useState(""),
    [notes, note] = useState("");
  const sessionTimes = history
    .filter((s) => (s.review?.session || "Default") === (session || "Default"))
    .map(value)
    .filter(Number.isFinite);
  const mean = sessionTimes.length
    ? sessionTimes.reduce((a, b) => a + b) / sessionTimes.length
    : undefined;
  const [phase, set] = useState<
    "ready" | "hold" | "armed" | "running" | "inspection" | "saved"
  >("ready");
  const [splits, setSplits] = useState<number[]>([]);
  const [showScramble, setShowScramble] = useState(false);
  const [elapsed, tick] = useState(0);
  const start = useRef(0),
    inspect = useRef<number | null>(null),
    hold = useRef<number>(0),
    penalty = useRef<Solve["penalty"]>("OK");
  function save(ms: number, p: Solve["penalty"]) {
    update({
      history: [
        {
          ms,
          at: Date.now(),
          sequence,
          penalty: p,
          tags,
          notes,
          review: {
            ...empty,
            session: session || "Default",
            method: splits.length === 3 ? "CFOP" : "Unspecified",
            ends: splits.length === 3 ? splits.map((ms) => ms / 1000) : [],
          },
        },
        ...history,
      ],
      sequence: scramble(),
    });
    inspect.current = null;
    tick(0);
    note("");
    set("saved");
  }
  useEffect(() => {
    if (phase === "saved" && !history.length) set("ready");
  }, [phase, history]);
  function down() {
    if (busy) return;
    if (phase === "running") {
      save(
        Math.max(1, Math.round(performance.now() - start.current)),
        penalty.current,
      );
      return;
    }
    if (phase === "hold" || phase === "armed") return;
    if (inspection && phase !== "inspection") {
      inspect.current = performance.now();
      tick(0);
      set("inspection");
      return;
    }
    set("hold");
    hold.current = window.setTimeout(() => set("armed"), 320);
  }
  function up() {
    clearTimeout(hold.current);
    if (phase === "hold")
      set(inspect.current !== null ? "inspection" : "ready");
    if (phase !== "armed") return;
    setSplits([]);
    start.current = performance.now();
    const delay =
      inspect.current !== null ? start.current - inspect.current : 0;
    penalty.current = delay >= 17000 ? "DNF" : delay >= 15000 ? "+2" : "OK";
    inspect.current = null;
    tick(0);
    set("running");
  }
  useEffect(() => {
    if (phase !== "running" && inspect.current === null) return;
    const id = setInterval(
      () => tick(performance.now() - (inspect.current ?? start.current)),
      inspect.current === null ? 16 : 100,
    );
    return () => clearInterval(id);
  }, [phase]);
  function split() {
    if (phase === "running" && cfopSplits && splits.length < 3)
      setSplits((list) =>
        list.length >= 3
          ? list
          : [
              ...list,
              Math.max(
                list.at(-1) ?? 0,
                Math.floor(performance.now() - start.current),
              ),
            ],
      );
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.code === "KeyS" &&
        e.type === "keydown" &&
        !e.repeat &&
        !(e.target as HTMLElement).closest("input,select,textarea") &&
        phase === "running" &&
        cfopSplits
      ) {
        e.preventDefault();
        split();
        return;
      }
      if (
        e.code !== "Space" ||
        (e.target as HTMLElement).closest("input,select,a,button:not(.pad)")
      )
        return;
      e.preventDefault();
      if (!e.repeat) e.type === "keydown" ? down() : up();
    }
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  });
  useEffect(() => () => clearTimeout(hold.current), []);
  return (
    <section
      className={timerFocus && phase === "running" ? "timer-focus" : undefined}
    >
      <div className="eyebrow">
        {phase === "saved" ? "Saved · next scramble" : phase}
      </div>
      {!(timerFocus && phase === "running") && (
        <p className="notation">{sequence}</p>
      )}
      {showScramble && (phase === "ready" || phase === "saved") && (
        <Viewer cube={apply(sequence)} />
      )}
      {(phase === "ready" || phase === "saved") && (
        <button
          disabled={busy}
          onClick={() => generate((sequence) => update({ sequence }))}
        >
          {busy ? "Generating…" : "Random-state scramble"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <button
        className={"pad " + phase}
        onPointerDown={(e) => {
          if (e.button === 0) {
            e.currentTarget.setPointerCapture(e.pointerId);
            down();
          }
        }}
        onPointerUp={up}
        onPointerCancel={() => {
          clearTimeout(hold.current);
          if (phase === "hold" || phase === "armed")
            set(inspect.current !== null ? "inspection" : "ready");
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.repeat) down();
        }}
        onKeyUp={(e) => {
          if (e.key === "Enter") up();
        }}
      >
        <strong>
          {inspect.current !== null
            ? elapsed >= 17000
              ? "DNF"
              : elapsed >= 15000
                ? "+2"
                : Math.ceil(15 - elapsed / 1000)
            : phase === "saved"
              ? history.length
                ? clock(value(history[0]))
                : "0.00"
              : timerFocus && phase === "running"
                ? "Solving"
                : clock(elapsed)}
        </strong>
        {phase === "running"
          ? "Tap or press Space to stop"
          : phase === "armed"
            ? "Release to start"
            : phase === "hold"
              ? "Keep holding…"
              : inspection && inspect.current === null
                ? "Tap or press Space for inspection"
                : "Hold here or hold Space until green"}
      </button>
      <div className="flex gap-3 flex-wrap items-center">
        {inspect.current !== null && (
          <span role="status">
            {elapsed >= 12000
              ? "12 seconds elapsed"
              : elapsed >= 8000
                ? "8 seconds elapsed"
                : ""}
          </span>
        )}
        {phase === "running" && cfopSplits && (
          <button disabled={splits.length === 3} onClick={split}>
            {splits.length === 3
              ? "Splits recorded"
              : "Mark " + phases[splits.length] + " · S"}
          </button>
        )}
      </div>
      {(phase === "ready" || phase === "saved") && (
        <div className="flex gap-3 flex-wrap items-center mb-4">
          <button onClick={() => setShowScramble(!showScramble)}>
            {showScramble ? "Hide scramble preview" : "Preview scramble"}
          </button>
          <label>
            <input
              type="checkbox"
              checked={!!cfopSplits}
              onChange={(e) => update({ cfopSplits: e.target.checked })}
            />{" "}
            CFOP splits
          </label>
          <label>
            <input
              type="checkbox"
              checked={!!timerFocus}
              onChange={(e) => update({ timerFocus: e.target.checked })}
            />{" "}
            Hide time while solving
          </label>
        </div>
      )}
      {(phase === "ready" || phase === "saved") && (
        <div className="row">
          <label>
            <input
              type="checkbox"
              checked={inspection}
              onChange={() => update({ inspection: !inspection })}
            />{" "}
            15 s inspection
          </label>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = e.currentTarget;
              save(
                Math.round(Number(new FormData(f).get("seconds")) * 1000),
                "OK",
              );
              f.reset();
            }}
          >
            <input
              type="number"
              required
              name="seconds"
              aria-label="Seconds"
              placeholder="Seconds"
              min=".01"
              max="86400"
              step=".01"
            />
            <button>Log time</button>
          </form>
        </div>
      )}
      {(phase === "ready" || phase === "saved") && (
        <details className="mt-5">
          <summary>
            Session · {session || "Default"} · {sessionTimes.length} completed ·
            Mean {clock(mean)}
          </summary>
          <div className="stack">
            <label>
              Session name
              <input
                className="w-full"
                maxLength={64}
                list="timer-sessions"
                value={session}
                onChange={(e) => update({ session: e.target.value })}
              />
            </label>
            <datalist id="timer-sessions">
              {Array.from(
                new Set([
                  "Default",
                  ...history.map((s) => s.review?.session || "Default"),
                ]),
              ).map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <label>
              Tags
              <input
                className="w-full"
                maxLength={120}
                value={tags}
                onChange={(e) => tag(e.target.value)}
              />
            </label>
            <label>
              Notes for the next solve
              <input
                className="w-full"
                maxLength={500}
                value={notes}
                onChange={(e) => note(e.target.value)}
              />
            </label>
          </div>
        </details>
      )}
    </section>
  );
}
