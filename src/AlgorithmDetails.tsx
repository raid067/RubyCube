import { useState, useRef, useEffect } from "react";
import { CaseDiagram } from "./CaseDiagram";
import { apply, invert } from "./cube";
import WorkerClass from "./worker?worker&inline";
export function AlgorithmDetails({ moves }: { moves: string }) {
  const [alternative, set] = useState(""),
    [message, say] = useState("");
  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  function alternate() {
    const start = apply(invert(moves));
    say("Finding an alternative…");
    const job = new WorkerClass();
    worker.current = job;
    job.onmessage = ({ data }) => {
      job.terminate();
      if (data.error) {
        say(data.error);
        return;
      }
      const candidate = ("U " + data.moves).trim();
      if (
        apply(candidate, start) !== apply(moves, start) ||
        candidate === moves
      ) {
        say("No distinct alternative found for this setup.");
        return;
      }
      set(candidate);
      say("Alternative verified from the same setup.");
    };
    job.onerror = () => {
      job.terminate();
      say("Alternative unavailable. Try again.");
    };
    job.postMessage(apply("U", start));
  }
  async function copy(sequence: string) {
    try {
      await navigator.clipboard.writeText(sequence);
      say("Algorithm copied.");
    } catch {
      say("Select and copy the notation above.");
    }
  }
  return (
    <div className="stack">
      <CaseDiagram moves={moves} />
      <button onClick={() => copy(moves)}>Copy algorithm</button>
      <button
        disabled={message === "Finding an alternative…"}
        onClick={alternate}
      >
        Find alternative
      </button>
      {alternative && (
        <>
          <p className="notation">{alternative}</p>
          <button onClick={() => copy(alternative)}>Copy alternative</button>
        </>
      )}
      <small role="status">{message}</small>
    </div>
  );
}
