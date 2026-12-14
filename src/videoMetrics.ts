export type Landmark = { x: number; y: number };
export type HandSample = { at: number; hands: Record<string, Landmark[]> };
export type VideoReview = {
  duration: number;
  samples: number;
  coverage: number;
  firstActivity: number | null;
  lastActivity: number | null;
  pauses: { start: number; end: number }[];
  gaps: { start: number; end: number }[];
};
const points = [0, 4, 8, 12, 16, 20];
const size = (h: Landmark[]) =>
  Math.max(0.035, Math.hypot(h[9].x - h[0].x, h[9].y - h[0].y));
export function summarizeHands(
  samples: HandSample[],
  duration: number,
): VideoReview {
  const intervals: {
    start: number;
    end: number;
    kind: "quiet" | "gap" | "active";
  }[] = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1],
      b = samples[i];
    const visible = Object.keys(b.hands);
    const matched = visible.filter((key) => a.hands[key]);
    const motion = matched.map((key) => {
      const previous = a.hands[key],
        current = b.hands[key];
      return (
        points.reduce(
          (sum, p) =>
            sum +
            Math.hypot(
              current[p].x - previous[p].x,
              current[p].y - previous[p].y,
            ),
          0,
        ) /
        (points.length * size(current) * (b.at - a.at))
      );
    });
    const kind =
      visible.length === 0 ||
      matched.length !== visible.length ||
      Object.keys(a.hands).length !== visible.length
        ? "gap"
        : Math.max(...motion) < 0.52
          ? "quiet"
          : "active";
    intervals.push({ start: a.at, end: b.at, kind });
  }
  function runs(
    kind: "quiet" | "gap",
    minimum: number,
    from: number,
    to: number,
  ) {
    const result: { start: number; end: number }[] = [];
    for (const item of intervals) {
      if (item.kind !== kind || item.start < from || item.end > to) continue;
      const last = result.at(-1);
      if (last && last.end === item.start) last.end = item.end;
      else result.push({ start: item.start, end: item.end });
    }
    return result.filter((x) => x.end - x.start >= minimum);
  }
  const active = intervals.filter((i) => i.kind === "active");
  const first = active[0]?.start ?? null,
    last = active.at(-1)?.end ?? null;
  return {
    duration,
    samples: samples.length,
    coverage: samples.length
      ? samples.filter((s) => Object.keys(s.hands).length > 0).length /
        samples.length
      : 0,
    firstActivity: first,
    lastActivity: last,
    pauses:
      first !== null && last !== null ? runs("quiet", 0.65, first, last) : [],
    gaps: runs("gap", 0.55, 0, duration),
  };
}
