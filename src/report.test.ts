import { expect, test } from "vitest";
import { analyze, empty, motionRanges } from "./report";
test("manual timeline validates and replays", () => {
  const s = { ms: 10000, at: 1, penalty: "OK" as const, sequence: "R U" };
  const r = { ...empty, moves: "U' R'", ends: [1, 5, 8], pauses: [[2, 3]] };
  expect(analyze(s, r)).toMatchObject({
    verified: true,
    tps: 0.2,
    splits: [1, 4, 3, 2],
    total: 1,
  });
  expect(() => analyze(s, { ...r, ends: [8, 5, 9] })).toThrow();
  expect(() =>
    analyze(s, {
      ...r,
      pauses: [
        [2, 4],
        [3, 5],
      ],
    }),
  ).toThrow();
});
test("still frames", () =>
  expect(
    motionRanges(
      [
        [0, 5],
        [1, 1],
        [1.5, 0],
        [2, 10],
        [3, 0],
      ],
      3.2,
    ),
  ).toEqual([[1, 2]]));
