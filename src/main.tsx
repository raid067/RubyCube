import { CsTimerImport } from "./CsTimerImport";
import {
  Daily,
  Share,
  TimesExport,
  importSequence,
  useScramble,
} from "./PracticeTools";
import { LabCube } from "./LabCube";
import { Cloud } from "./Cloud";
import { Learn, Trainer } from "./Academy";
import { Progress, Coach } from "./Progress";
import { Analysis } from "./Analysis";
import { Record as Recorder } from "./Record";
import { Scan } from "./Scan";
import { Solve as SolvePage } from "./Solve";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Link, NavLink, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  Box,
  Boxes,
  LayoutDashboard,
  Timer as Stopwatch,
  ChartNoAxesCombined,
  Settings,
  ScanLine,
  Video,
  BookOpen,
  Activity,
  Shuffle,
  Trophy,
  History,
  ArrowRight,
  Menu,
  X,
  HardDrive,
  ChevronRight,
  Layers,
  Target,
} from "lucide-react";
import { useStudio, update } from "./store";
import {
  apply,
  format,
  scramble,
  counts,
  invert,
  simplify,
  isSolved,
} from "./cube";
import { Viewer } from "./Viewer";
import { Timer } from "./Timer";
import { average, value, clock, type Solve } from "./stats";
import "./style.css";
const pages = [
  ["Home", LayoutDashboard],
  ["Timer", Stopwatch],
  ["Cube lab", Box],
  ["Progress", ChartNoAxesCombined],
  ["Solve", Boxes],
  ["Scan cube", ScanLine],
  ["Record", Video],
  ["Analysis", Activity],
  ["Learn", BookOpen],
  ["Algorithms", Layers],
  ["Settings", Settings],
] as const;
const url = (i: number) =>
  i ? "/" + pages[i][0].toLowerCase().replace(" ", "-") : "/";
function Stats() {
  const h = useStudio((s) => s.history);
  const values = [
    h.length ? value(h[0]) : undefined,
    h.length ? h.reduce((b, s) => Math.min(b, value(s)), Infinity) : undefined,
    average(h, 5),
    average(h, 12),
  ];
  return (
    <div className="stats">
      {[History, Trophy, Activity, ChartNoAxesCombined].map((Icon, i) => (
        <section key={i}>
          <div className="flex items-center gap-2">
            <Icon size={17} />
            {["Last solve", "Best single", "Average of 5", "Average of 12"][i]}
          </div>
          <b>{clock(values[i])}</b>
          {Number.isFinite(values[i]) && " s"}
        </section>
      ))}
    </div>
  );
}
function Results({ limit = 50 }) {
  const h = useStudio((s) => s.history);
  return (
    <section>
      <div className="row">
        <h2>Recent solves</h2>
        <small>{h.length} total</small>
      </div>
      {!h.length && (
        <div className="empty">
          <History />
          <h3>No solves yet</h3>Your timed solves will appear here.
        </div>
      )}
      {h.slice(0, limit).map((s, i) => (
        <details key={s.at}>
          <summary>
            {clock(value(s))} {s.penalty === "OK" ? "" : s.penalty} ·{" "}
            {new Date(s.at).toLocaleString()}
          </summary>
          <p>
            {s.name} {s.tags} {s.notes}
          </p>
          <p>{s.sequence}</p>
          <div className="row">
            <select
              aria-label="Penalty"
              value={s.penalty}
              onChange={(e) =>
                update({
                  history: h.map((t) =>
                    t === s
                      ? { ...s, penalty: e.target.value as Solve["penalty"] }
                      : t,
                  ),
                })
              }
            >
              <option>OK</option>
              <option>+2</option>
              <option>DNF</option>
            </select>
            <button
              onClick={() =>
                confirm("Delete this solve?") &&
                update({ history: h.filter((t) => t !== s) })
              }
            >
              Delete
            </button>
          </div>
        </details>
      ))}
    </section>
  );
}
function Home() {
  const { sequence, history } = useStudio();
  const today = history.filter(
    (h) => new Date(h.at).toDateString() === new Date().toDateString(),
  ).length;
  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow">
            <span /> 3 × 3 practice
          </div>
          <h1>Ready to cube?</h1>
          <p>Scramble your cube and beat your best time.</p>
          <div className="flex gap-3 flex-wrap">
            <Link className="primary" to="/timer">
              <Stopwatch />
              Start timer
            </Link>
            <Link className="btn" to="/cube-lab">
              <Box />
              Cube lab
            </Link>
          </div>
        </div>
        <Viewer cube={apply(sequence)} hero />
      </section>
      <Stats />
      <section className="row">
        <Link className="btn" to="/scan-cube">
          <ScanLine />
          Scan cube
        </Link>
        <Link className="btn" to="/record">
          <Video />
          Record solve
        </Link>
        <Link className="textlink" style={{ margin: 0 }} to="/progress">
          {history.filter((s) => Date.now() - s.at < 604800000).length} solves
          in 7 days →
        </Link>
      </section>
      <Coach />
      <Daily />
      <div className="split">
        <section>
          <div className="row">
            <h2>Current scramble</h2>
            <button
              aria-label="New scramble"
              onClick={() => update({ sequence: scramble() })}
            >
              <Shuffle size={17} /> Shuffle
            </button>
          </div>
          <p className="notation">{sequence || "Solved cube"}</p>
          <Viewer cube={apply(sequence)} />
          <Link className="textlink" to="/cube-lab">
            Edit in cube lab <ArrowRight size={16} />
          </Link>
        </section>
        <div className="stack">
          <section>
            <div className="row">
              <h2>Daily goal</h2>
              <Target color="var(--accent)" />
            </div>
            <p>
              <b>{today}</b> / 5 solves today
            </p>
            <progress value={today} max="5" />
          </section>
          <Results limit={3} />
        </div>
      </div>
    </>
  );
}
function Lab() {
  const { search } = useLocation();
  const { generate, busy, error: failure } = useScramble();
  const sequence = useStudio((s) => s.sequence);
  const [draft, edit] = useState(importSequence(search) ?? sequence);
  let cube = "",
    error = "";
  try {
    cube = apply(draft);
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <section>
      <h2>Scramble editor</h2>
      <button disabled={busy} onClick={() => generate(edit)}>
        {busy ? "Generating…" : "Random-state scramble"}
      </button>
      {failure && <p role="alert">{failure}</p>}
      <p>
        Use spaces between turns. A prime (′) reverses a turn and 2 makes a half
        turn.
      </p>
      <textarea
        aria-label="Moves"
        maxLength={2000}
        value={draft}
        onChange={(e) => edit(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {["U", "R", "F", "D", "L", "B", "R'", "U'", "M", "x", "y", "z"].map(
          (m) => (
            <button key={m} onClick={() => edit((draft + " " + m).trim())}>
              {m}
            </button>
          ),
        )}
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <div className="row my-5">
            <button onClick={() => edit(invert(draft))}>Invert</button>
            <button onClick={() => edit(simplify(draft))}>Simplify</button>
            <button onClick={() => edit("")}>Reset</button>
          </div>
          <LabCube cube={cube} turn={(m) => edit((d) => format(d + " " + m))} />
          <Share sequence={draft} /> <Share sequence={draft} solve />
          <p className="text-center">
            {isSolved(cube) ? "Solved" : "Scrambled"} · {counts(draft).htm} HTM
            · {counts(draft).qtm} QTM
          </p>
          <Link
            className="primary"
            to="/timer"
            onClick={() => update({ sequence: format(draft) })}
          >
            Use in timer <ChevronRight />
          </Link>
          <Link
            className="textlink mt-4"
            to="/solve"
            onClick={() => update({ sequence: format(draft) })}
          >
            Solve this scramble
          </Link>
        </>
      )}
    </section>
  );
}
function Preferences() {
  const { blue, background, sticker, contrast } = useStudio();
  return (
    <section>
      <h2>Appearance</h2>
      <p>Choose an accent for the dark theme.</p>
      <button onClick={() => update({ blue: !blue })}>
        Switch to {blue ? "ruby red" : "electric blue"}
      </button>
      <div className="flex flex-wrap items-center gap-4 mt-4">
        <label>
          Background{" "}
          <input
            type="color"
            value={background || "#0c0e13"}
            onChange={(e) => update({ background: e.target.value })}
          />
        </label>
        <label>
          Sticker shape{" "}
          <select
            value={sticker || "rounded"}
            onChange={(e) =>
              update({ sticker: e.target.value as "rounded" | "square" })
            }
          >
            <option value="rounded">Rounded</option>
            <option value="square">Square</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={!!contrast}
            onChange={(e) => update({ contrast: e.target.checked })}
          />{" "}
          Sticker letters
        </label>
        <button
          onClick={() =>
            update({
              background: undefined,
              contrast: false,
              sticker: undefined,
            })
          }
        >
          Reset appearance
        </button>
      </div>
      <h2 className="mt-8">Device storage</h2>
      <p>
        Times, notes, training and your confirmed scan stay in this browser.
        Clearing browser data removes them.
      </p>
      <div className="row">
        <a
          className="btn"
          download="rubycube.json"
          href={
            "data:application/json;charset=utf-8," +
            encodeURIComponent(JSON.stringify(useStudio.getState()))
          }
        >
          Export all data
        </a>
        <TimesExport />
        <button
          onClick={() => {
            if (confirm("Erase all RubyCube data in this browser?"))
              update({
                history: [],
                scan: undefined,
                session: "Default",
                yellowTop: true,
                drills: [],
                done: [],
                attempts: [],
                custom: [],
                blue: false,
                background: undefined,
                contrast: false,
                sticker: undefined,
                inspection: false,
                cfopSplits: false,
                timerFocus: false,
                sequence: scramble(),
              });
          }}
        >
          Erase local data
        </button>
      </div>
      <CsTimerImport />
      <Cloud />
      <a className="textlink" href="/feature-report.html">
        Public feature report
      </a>
    </section>
  );
}
function App() {
  const { pathname } = useLocation(),
    [open, toggle] = useState(false);
  const i = Math.max(
    0,
    pages.findIndex((_, j) => url(j) === pathname),
  );
  const { background, sticker } = useStudio();
  const yellow = useStudio((s) => s.yellowTop);
  const blue = useStudio((s) => s.blue),
    reduce = useReducedMotion();
  return (
    <div
      data-sticker={sticker}
      className={blue ? "blue" : ""}
      style={{ backgroundColor: background, minHeight: "100vh" }}
    >
      <aside className={open ? "open" : ""}>
        <div className="brand">
          <Boxes />
          RubyCube
          <button
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav>
          {pages.map(([name, Icon], j) => (
            <div key={name}>
              <NavLink to={url(j)} onClick={() => toggle(false)}>
                <Icon />
                {name}
              </NavLink>
            </div>
          ))}
        </nav>
      </aside>
      <main>
        <header className="row">
          <h2>{i ? pages[i][0] : "Overview"}</h2>
          {[0, 2, 8, 9, 10].includes(i) ? (
            <button
              className="orientation"
              aria-label="Yellow top"
              aria-pressed={yellow}
              onClick={() => update({ yellowTop: !yellow })}
            >
              <i style={{ background: yellow ? "#ffda41" : "#f3f7ff" }} />
              {yellow ? "Yellow" : "White"} top ⇄
            </button>
          ) : (
            <small className="flex gap-2 items-center">
              <HardDrive size={16} /> Local first
            </small>
          )}
        </header>
        <div id="warning" role="alert" />
        <motion.div
          className="stack"
          key={i}
          initial={reduce ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {[
            <Home />,
            <>
              <Timer />
              <Stats />
              <Results />
            </>,
            <Lab />,
            <>
              <Stats />
              <Progress />
              <Results limit={Infinity} />
            </>,
            <SolvePage />,
            <Scan />,
            <Recorder />,
            <Analysis />,
            <Learn />,
            <Trainer />,
          ][i] ?? <Preferences />}
        </motion.div>
      </main>
    </div>
  );
}
export default App;
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <HashRouter>
      <App />
    </HashRouter>,
  );
