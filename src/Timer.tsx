import { useScramble } from "./PracticeTools";
import { empty } from "./report";
import { useEffect, useRef, useState } from "react";
import { clock, value, type Solve } from "./stats";
import { useStudio, update } from "./store";
import { scramble } from "./cube";
export function Timer() {
  const { generate, busy, error } = useScramble();
  const { history, sequence, inspection, session = "Default" } = useStudio();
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
            method: "Unspecified",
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
    start.current = performance.now();
    const delay =
      inspect.current !== null ? start.current - inspect.current : 0;
    penalty.current = delay > 17000 ? "DNF" : delay > 15000 ? "+2" : "OK";
    inspect.current = null;
    tick(0);
    set("running");
  }
  useEffect(() => {
    if (phase !== "running" && inspect.current === null) return;
    const id = setInterval(
      () => tick(performance.now() - (inspect.current ?? start.current)),
      16,
    );
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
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
    <section>
      <div className="eyebrow">
        {phase === "saved" ? "Saved · next scramble" : phase}
      </div>
      <p className="notation">{sequence}</p>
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
            ? elapsed > 17000
              ? "DNF"
              : elapsed > 15000
                ? "+2"
                : Math.ceil(15 - elapsed / 1000)
            : phase === "saved"
              ? history.length
                ? clock(value(history[0]))
                : "0.00"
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
                value={session}
                onChange={(e) => update({ session: e.target.value })}
              />
            </label>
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
