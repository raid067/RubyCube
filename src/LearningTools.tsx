import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useStudio, update } from "./store";
import { apply, format, invert, isSolved } from "./cube";
import { lessons } from "./lessons";
import { library, type Algorithm } from "./training";
import { value } from "./stats";
import { Viewer } from "./Viewer";

export function CasePreference({ algo }: { algo: Algorithm }) {
  const { known = [], preferred = {} } = useStudio();
  const [draft, edit] = useState(preferred[algo.name] || algo.moves),
    [notice, say] = useState("");
  const marked = known.includes(algo.name);
  function save() {
    try {
      const moves = format(draft);
      const result = apply(moves, apply(invert(algo.moves)));
      const matches = (i: number) =>
        result[i] === result[Math.floor(i / 9) * 9 + 4];
      const oriented = [...Array(54).keys()].every(
        (i) => matches(i) || (((i >= 9 && i < 27) || i >= 36) && i % 9 < 3),
      );
      const allowed = algo.group.includes("OLL")
        ? oriented
        : algo.group.includes("PLL")
          ? ["", "U", "U2", "U'"].some((auf) => isSolved(apply(auf, result)))
          : isSolved(result);
      if (!moves || !allowed)
        throw Error(
          "The sequence must complete this case from the displayed setup.",
        );
      update({ preferred: { ...preferred, [algo.name]: moves } });
      say("Preferred sequence saved.");
    } catch (e) {
      say((e as Error).message);
    }
  }
  return (
    <div className="stack">
      <label>
        <input
          type="checkbox"
          checked={marked}
          onChange={() =>
            update({
              known: marked
                ? known.filter((n) => n !== algo.name)
                : [...known, algo.name],
            })
          }
        />{" "}
        I know this case
      </label>
      <details>
        <summary>My algorithm</summary>
        <label>
          Preferred moves
          <input
            className="w-full"
            maxLength={500}
            value={draft}
            onChange={(e) => edit(e.target.value)}
          />
        </label>
        <button onClick={save}>Save sequence</button>
        <button
          onClick={() => {
            const next = { ...preferred };
            delete next[algo.name];
            update({ preferred: next });
            edit(algo.moves);
            say("Library sequence restored.");
          }}
        >
          Use library sequence
        </button>
        <p role="status">{notice}</p>
      </details>
    </div>
  );
}
export function Roadmap() {
  const done = useStudio((s) => s.done) || [];
  return (
    <section>
      <h2>CFOP roadmap</h2>
      {[
        {
          name: "Beginner layers",
          ids: [3, 4, 5, 6, 7, 8, 9],
          tip: "Solve each layer three times without reading the next move.",
        },
        {
          name: "F2L and two-look last layer",
          ids: [15, 10, 11],
          tip: "Track one corner and its matching edge. Drill last-layer cases from their inverse setups.",
        },
        {
          name: "Full CFOP",
          ids: [12, 13, 16, 17],
          tip: "Add one PLL or OLL at a time and revisit missed cases in Algorithms.",
        },
      ].map((stage) => (
        <div key={stage.name}>
          <h3>{stage.name}</h3>
          <p>{stage.tip}</p>
          <ul>
            {stage.ids.map((i) => (
              <li key={i}>
                <Link to={"/learn?lesson=" + (i + 1)}>
                  {done.includes(i) ? "✓ Completed" : "□ To learn"} ·{" "}
                  {lessons[i][0]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <small>Complete a lesson quiz to check it off.</small>
    </section>
  );
}
const grips = [
  {
    name: "Right trigger",
    moves: "R U R' U'",
    cues: [
      "Right wrist turns the right face up",
      "Right index flicks the back-right top edge",
      "Right wrist returns to its starting grip",
      "Left index flicks the back-left top edge",
    ],
  },
  {
    name: "Sune",
    moves: "R U R' U R U2 R'",
    cues: [
      "Right wrist up",
      "Right index flick",
      "Right wrist back",
      "Right index flick",
      "Right wrist up",
      "Right index then middle finger for the double flick",
      "Right wrist back",
    ],
  },
];
export function Grips() {
  const [selected, pick] = useState(0),
    [step, seek] = useState(0),
    [playing, play] = useState(false);
  const guide = grips[selected],
    moves = guide.moves.split(" ");
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => seek((i) => (i + 1) % moves.length), 1000);
    return () => clearInterval(t);
  }, [playing, moves.length]);
  return (
    <section>
      <h2>Finger trick loops</h2>
      <label>
        Sequence{" "}
        <select
          value={selected}
          onChange={(e) => {
            pick(+e.target.value);
            seek(0);
          }}
        >
          {grips.map((g, i) => (
            <option key={g.name} value={i}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <p>
        Rest both thumbs on the front face and support the back with your
        fingers. Keep your left hand steady through the right turns.
      </p>
      <Viewer
        cube={apply(
          moves.slice(0, step + 1).join(" "),
          apply(invert(guide.moves)),
        )}
      />
      <svg
        viewBox="0 0 240 100"
        role="img"
        aria-label={"Grip position: " + guide.cues[step]}
        style={{ maxWidth: 320, width: "100%" }}
      >
        <rect x="85" y="23" width="70" height="60" rx="5" fill="#435574" />
        <path
          d="M85 43h70m-70 20h70m-47-40v60m23-60v60"
          stroke="white"
          fill="none"
        />
        <g fill="#ecc49c" stroke="#785a45" strokeWidth="2">
          <path d="M43 88Q35 67 56 48L80 25Q90 19 88 28L73 51L88 47Q98 48 90 57L73 80L66 90Z" />
          <path d="M197 88Q205 67 184 48L160 25Q150 19 152 28L167 51L152 47Q142 48 150 57L167 80L174 90Z" />
        </g>
        <circle
          key={selected + "-" + step}
          r="6"
          fill="#ffdd55"
          stroke="#221810"
          cx={moves[step] === "U'" ? 85 : 154}
          cy={moves[step][0] === "R" ? 59 : 25}
        >
          {playing && (
            <animateTransform
              attributeName="transform"
              type="translate"
              from="0 0"
              to={
                moves[step][0] === "R"
                  ? moves[step] === "R"
                    ? "0 -24"
                    : "0 24"
                  : moves[step] === "U'"
                    ? "28 0"
                    : "-28 0"
              }
              dur=".85s"
              fill="freeze"
            />
          )}
        </circle>
      </svg>
      <div className="gripMap" aria-label="Active fingers">
        {[
          "Left index",
          "Left thumb",
          "Right thumb",
          "Right index",
          "Right middle",
          "Right wrist",
        ].map((n, i) => {
          const active =
            moves[step][0] === "R"
              ? i === 5
              : moves[step] === "U'"
                ? i === 0
                : i === 3 || (moves[step] === "U2" && i === 4);
          return (
            <span key={n} className={active ? "active" : ""}>
              {n}
            </span>
          );
        })}
      </div>
      <p>
        {step + 1}. <strong>{moves[step]}</strong> · {guide.cues[step]}
      </p>
      <button onClick={() => play(!playing)}>
        {playing ? "Pause loop" : "Play loop"}
      </button>
      <button
        onClick={() => {
          play(false);
          seek((step + 1) % moves.length);
        }}
      >
        Next grip
      </button>
    </section>
  );
}
export function Milestones() {
  const { history, known = [] } = useStudio();
  const valid = history.filter((s) => Number.isFinite(value(s)));
  const days = new Set(
    history.map((s) => new Date(s.at).toISOString().slice(0, 10)),
  );
  const now = new Date(),
    day = (offset: number) =>
      new Date(now.getTime() - offset * 86400000).toISOString().slice(0, 10);
  let offset = days.has(day(0)) ? 0 : 1,
    streak = 0;
  while (days.has(day(offset++))) streak++;
  const pll = library.filter((a) => a.group === "PLL");
  return (
    <section>
      <h2>Achievements</h2>
      <p>{streak}-day practice streak · UTC</p>
      {[
        ["First sub-60", valid.some((s) => value(s) < 60000)],
        ["100 completed solves", valid.length >= 100],
        ["All PLLs learned", pll.every((a) => known.includes(a.name))],
      ].map(([name, earned]) => (
        <p key={String(name)}>
          {earned ? "✓ Earned" : "□ In progress"} · {name}
        </p>
      ))}
    </section>
  );
}
