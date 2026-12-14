import { useState } from "react";
import { readCsTimer } from "./cstimer";
import { useStudio, update } from "./store";
export function CsTimerImport() {
  const [message, set] = useState("");
  const [busy, wait] = useState(false);
  return (
    <details>
      <summary>Import 3×3 solves from csTimer</summary>
      <p>
        Choose a csTimer file export. RubyCube adds supported solves as separate
        sessions and skips repeats. The file stays in this browser.
      </p>
      <input
        type="file"
        aria-label="csTimer export"
        accept=".txt,.json"
        disabled={busy}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          wait(true);
          try {
            if (file.size > 10_000_000)
              throw Error("Choose an export smaller than 10 MB.");
            const raw = await file.text();
            const { history } = useStudio.getState();
            const { imported, skipped, duplicate } = readCsTimer(raw, history);
            if (imported.length)
              update({
                history: [...history, ...imported].sort((a, b) => b.at - a.at),
              });
            set(
              imported.length +
                " added · " +
                duplicate +
                " already imported · " +
                skipped +
                " unsupported or invalid.",
            );
          } catch (e) {
            set((e as Error).message);
          } finally {
            wait(false);
          }
        }}
      />
      <p role="status">{message}</p>
    </details>
  );
}
