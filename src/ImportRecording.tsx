import { useState } from "react";
import { format } from "./cube";
import { update } from "./store";
import { passRecording } from "./recordedClip";
export function ImportRecording({ onImport }: { onImport: () => void }) {
  const [file, pick] = useState<File | null>(null),
    [scramble, edit] = useState(""),
    [duration, time] = useState(""),
    [message, say] = useState("");
  function importFile() {
    try {
      if (
        !file ||
        file.size > 150 * 1024 * 1024 ||
        !/\.(mp4|webm)$/i.test(file.name)
      )
        throw Error("Choose an MP4 or WebM file up to 150 MB.");
      const sequence = format(scramble),
        ms = Math.round(Number(duration) * 1000);
      if (!sequence) throw Error("Enter the scramble used in this recording.");
      if (!Number.isSafeInteger(ms) || ms <= 0 || ms > 86400000)
        throw Error("Enter the solve time in seconds.");
      const at = Date.now();
      passRecording(at, file);
      update((s) => ({
        history: [
          {
            at,
            ms,
            sequence,
            penalty: "OK",
            source: "Video import",
            name: "Imported recording",
          },
          ...s.history,
        ],
      }));
      pick(null);
      say("Recording opened.");
      onImport();
    } catch (e) {
      say((e as Error).message);
    }
  }
  return (
    <details>
      <summary>Import a recorded solve</summary>
      <p>
        Use a clip from your phone or laptop. Enter the scramble in its original
        orientation. The video stays in this tab. Save your annotations to keep
        the reconstruction.
      </p>
      <label>
        Recording file
        <input
          type="file"
          accept="video/mp4,video/webm"
          onChange={(e) => pick(e.target.files?.[0] || null)}
        />
      </label>
      <label>
        Recorded scramble
        <input
          value={scramble}
          onChange={(e) => edit(e.target.value)}
          maxLength={2000}
        />
      </label>
      <label>
        Solve duration (seconds)
        <input
          type="number"
          min=".01"
          step=".01"
          value={duration}
          onChange={(e) => time(e.target.value)}
        />
      </label>
      <button onClick={importFile}>Open recorded solve</button>
      <p role="status">{message}</p>
    </details>
  );
}
