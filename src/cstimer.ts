import { format } from "./cube";
import { empty } from "./report";
import type { Solve } from "./stats";

function object(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      return object(JSON.parse(value));
    } catch {
      return {};
    }
  }
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
export function readCsTimer(raw: string, history: Solve[]) {
  const data = object(raw);
  const sessions = Object.entries(data).filter(([key]) =>
    /^session\d+$/.test(key),
  );
  if (!sessions.length)
    throw Error("Choose a csTimer export with at least one session.");
  const properties = object(data.properties);
  const metadata = object(properties.sessionData);
  const key = (s: Solve) =>
    JSON.stringify([s.review?.session, s.at, s.ms, s.sequence]);
  const seen = new Set(history.filter((s) => s.source === "csTimer").map(key));
  const imported: Solve[] = [];
  let skipped = 0,
    duplicate = 0;
  for (const [id, rows] of sessions) {
    let entries = rows;
    if (typeof entries === "string") {
      try {
        entries = JSON.parse(entries);
      } catch {
        entries = null;
      }
    }
    if (!Array.isArray(entries)) {
      skipped++;
      continue;
    }
    const meta = object(metadata[id.slice(7)]);
    const kind = object(meta.opt).scrType ?? properties.scrType;
    if (
      typeof kind === "string" &&
      !["333", "333oh", "333ni", "333ft"].includes(kind)
    ) {
      skipped += entries.length;
      continue;
    }
    const name =
      typeof meta.name === "string" ? meta.name.trim().slice(0, 55) : "";
    const session = "csTimer · " + (name || id.slice(7));
    for (const row of entries) {
      if (!Array.isArray(row) || !Array.isArray(row[0])) {
        skipped++;
        continue;
      }
      const [[flag, ms], scramble, comment, timestamp] = row;
      if (
        ![0, 2000, -1].includes(flag) ||
        !Number.isInteger(ms) ||
        ms < 1 ||
        ms > 86400000 ||
        !Number.isInteger(timestamp) ||
        timestamp < 0 ||
        timestamp > 4102444800 ||
        typeof scramble !== "string" ||
        scramble.length > 2000 ||
        !/^\s*(?:[URFDLB]['2]?\s*)+\s*$/.test(scramble)
      ) {
        skipped++;
        continue;
      }
      let sequence: string;
      try {
        sequence = format(scramble);
      } catch {
        skipped++;
        continue;
      }
      const solve: Solve = {
        at: timestamp * 1000,
        ms,
        sequence,
        penalty: flag === -1 ? "DNF" : flag === 2000 ? "+2" : "OK",
        notes: typeof comment === "string" ? comment.slice(0, 500) : "",
        source: "csTimer",
        review: { ...empty, session, method: "Unspecified" },
      };
      const fingerprint = key(solve);
      if (seen.has(fingerprint)) {
        duplicate++;
        continue;
      }
      seen.add(fingerprint);
      imported.push(solve);
    }
  }
  return { imported, skipped, duplicate };
}
