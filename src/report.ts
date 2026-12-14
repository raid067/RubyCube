import { counts, parse, apply, isSolved } from "./cube";
import { value, type Solve } from "./stats";
export type Review = {
  moves: string;
  turnTimes?: number[];
  ends: number[];
  pauses: number[][];
  events: string;
  session: string;
  method: string;
  cube: string;
};
export const phases = ["Cross", "F2L", "OLL", "PLL"];
export const empty: Review = {
  moves: "",
  ends: [],
  pauses: [],
  events: "",
  session: "Default",
  method: "CFOP",
  cube: "3×3",
};
export function analyze(s: Solve, r: Review) {
  const { moves, ends, pauses } = r;
  const duration = s.ms / 1000;
  if (
    ends.length &&
    (ends.length !== 3 ||
      ends.some(
        (v, i) => !Number.isFinite(v) || v < (ends[i - 1] || 0) || v > duration,
      ))
  )
    throw Error(
      "Enter three increasing phase end times within your solve, or leave all blank.",
    );
  if (
    pauses.some(
      ([a, b], i) =>
        !Number.isFinite(a + b) ||
        a < 0 ||
        b <= a ||
        b > duration + 0.001 ||
        a < (pauses[i - 1]?.[1] || 0),
    )
  )
    throw Error(
      "Pause ranges must be in time order, without overlap and inside the solve.",
    );
  const splits = ends.length
    ? [...ends, duration].map((n, i) => n - (ends[i - 1] || 0))
    : [];
  const turns = moves.trim() ? counts(moves) : undefined;
  const rotations = parse(moves).filter((t) => /^[xyz]/.test(t)).length;
  const verified = !!turns && isSolved(apply(moves, apply(s.sequence)));
  const lengths = pauses.map(([a, b]) => b - a);
  const total = lengths.reduce((a, b) => a + b, 0);
  return {
    turns,
    verified,
    rotations,
    splits,
    tps: turns ? turns.htm / duration : undefined,
    total,
    longest: Math.max(0, ...lengths),
    mean: total / lengths.length || 0,
  };
}
export function advice(h: Solve[]) {
  const times = h.map(value).filter(Number.isFinite);
  if (times.length < 2) return "Log two completed solves for a comparison.";
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const n = Math.min(5, Math.floor(times.length / 2)),
    now = mean(times.slice(0, n)),
    prev = mean(times.slice(n, 2 * n));
  return (
    "Your latest " +
    n +
    " averaged " +
    (now / 1000).toFixed(2) +
    " s, " +
    (Math.abs(prev - now) / 1000).toFixed(2) +
    " s " +
    (prev >= now ? "faster" : "slower") +
    " than the previous " +
    n +
    ". Aim for " +
    ((now * 0.98) / 1000).toFixed(2) +
    " s over the next " +
    n +
    "."
  );
}
export function motionRanges(frames: [number, number][], duration: number) {
  const out: number[][] = [];
  let start: number | undefined;
  for (const [time, change] of [...frames, [duration, Infinity]]) {
    if (change < 3) {
      start ??= time;
    } else if (start !== undefined) {
      if (time - start >= 0.5) out.push([start, time]);
      start = undefined;
    }
  }
  return out;
}
