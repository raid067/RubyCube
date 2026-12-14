import { test, expect } from "vitest";
import { summarizeHands, type HandSample } from "./videoMetrics";
const hand = (x: number) =>
  Array.from({ length: 21 }, (_, i) => ({ x, y: i / 100 }));
test("reports a pause only between observed activity, with missing frames separate", () => {
  const samples = Array.from<unknown, HandSample>({ length: 17 }, (_, i) => ({
    at: i * 0.25,
    hands:
      i > 11
        ? ({} as HandSample["hands"])
        : { Left: hand(i === 0 ? 0 : i < 9 ? 0.1 : 0.3) },
  }));
  const result = summarizeHands(samples, 4);
  expect(result.pauses).toEqual([{ start: 0.25, end: 2 }]);
  expect(result.gaps).toEqual([{ start: 2.75, end: 4 }]);
  expect(result.coverage).toBe(12 / 17);
});
test("no hand means no inferred motion or pauses", () => {
  const samples = [0, 0.5, 1].map((at) => ({ at, hands: {} }));
  expect(summarizeHands(samples, 1)).toMatchObject({
    coverage: 0,
    firstActivity: null,
    lastActivity: null,
    pauses: [],
  });
});
