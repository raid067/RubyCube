export type Solve = {
  videoReview?: import("./videoMetrics").VideoReview;
  review?: import("./report").Review;
  name?: string;
  tags?: string;
  notes?: string;
  source?: string;
  ms: number;
  at: number;
  sequence: string;
  penalty: "OK" | "+2" | "DNF";
};
export const value = (s: Solve) =>
  s.penalty === "DNF" ? Infinity : s.ms + (s.penalty === "+2" ? 2000 : 0);
export function average(list: Solve[], n: number) {
  if (list.length < n) return;
  const times = list
    .slice(0, n)
    .map(value)
    .sort((a, b) => a - b);
  const cut = Math.ceil(n * 0.05);
  return times.slice(cut, -cut).reduce((a, b) => a + b, 0) / (n - 2 * cut);
}
export const clock = (n?: number) =>
  n === undefined
    ? "—"
    : !isFinite(n)
      ? "DNF"
      : (Math.round(n / 10) / 100).toFixed(2);
