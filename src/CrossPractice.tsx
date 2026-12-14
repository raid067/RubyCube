import { useEffect, useRef, useState } from "react";
import WorkerClass from "./worker?worker&inline";
import { apply, counts, format } from "./cube";
import { crossComplete } from "./cross";
import { LabCube } from "./LabCube";
import { useOrientation } from "./orientation";

type CrossCase = { sequence: string; solution: string[] };
export function CrossPractice() {
  const [level, setLevel] = useState<"any" | "easy" | "hard">("any");
  const [challenge, setChallenge] = useState<CrossCase>();
  const [moves, setMoves] = useState("");
  const [hint, reveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [practice, setPractice] = useState(0);
  const worker = useRef<Worker | null>(null);
  const { colors } = useOrientation();
  const cube = challenge ? apply(challenge.sequence + " " + moves) : "";
  const solved = !!cube && crossComplete(cube);
  useEffect(() => () => worker.current?.terminate(), []);
  function next() {
    setBusy(true);
    setError("");
    try {
      const job = new WorkerClass();
      worker.current = job;
      function finish() {
        job.terminate();
        worker.current = null;
        setBusy(false);
      }
      job.onmessage = ({ data }) => {
        finish();
        if (data.error) {
          setError(data.error);
          return;
        }
        setChallenge(data.cross);
        retry();
      };
      job.onerror = () => {
        finish();
        setError("Cross trainer unavailable. Try again.");
      };
      job.postMessage({ cross: level });
    } catch {
      setBusy(false);
      setError("Cross trainer unavailable. Try again.");
    }
  }
  function retry() {
    setMoves("");
    reveal(false);
    setPractice((n) => n + 1);
  }
  const count = counts(moves).htm;
  return (
    <section className="stack">
      <h2>CFOP cross trainer</h2>
      <p>
        Plan all four {colors[3]} edges on the bottom. Match each edge to its
        side center. Try on your own cube or use the virtual cube.
      </p>
      <div className="row">
        <label>
          Difficulty{" "}
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as typeof level)}
          >
            <option value="any">Any</option>
            <option value="easy">1–4 moves</option>
            <option value="hard">7–8 moves</option>
          </select>
        </label>
        <button className="primary" disabled={busy} onClick={next}>
          {busy ? "Finding a case…" : "New cross"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {challenge && (
        <>
          <div className="notation">{challenge.sequence}</div>
          <LabCube
            doubles
            key={practice}
            cube={cube}
            turn={(m) => {
              if (!solved) setMoves((path) => format(path + " " + m));
            }}
          />
          <div role="status">
            {solved
              ? "Cross complete in " +
                count +
                " moves. Shortest: " +
                challenge.solution.length +
                "."
              : count + " moves"}
          </div>
          <div className="row">
            <button onClick={retry}>Retry this scramble</button>
            <button onClick={() => reveal(!hint)}>
              {hint ? "Hide shortest cross" : "Show shortest cross"}
            </button>
          </div>
          {hint && (
            <p className="notation">
              {challenge.solution.length} HTM · {challenge.solution.join(" ")}
            </p>
          )}
        </>
      )}
    </section>
  );
}
