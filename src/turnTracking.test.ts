import { it, expect } from "vitest";
import { apply, faces, invert } from "./cube";
import { calibrate, turnTracker, samplingGrid, type RGB } from "./turnTracking";
const colors: RGB[] = [
  [245, 245, 245],
  [205, 25, 25],
  [40, 185, 45],
  [245, 225, 25],
  [245, 130, 10],
  [35, 65, 220],
];
const sample = (state: string) =>
  [0, 2, 1].flatMap((face) =>
    Array.from(
      state.slice(face * 9, face * 9 + 9),
      (c) => colors[faces.indexOf(c)],
    ),
  );
it("reads the six known turns and ignores an occluded frame", () => {
  const scramble = "R U F2 L D B",
    initial = apply(scramble),
    read = calibrate(initial, sample(initial)),
    tracker = turnTracker(initial);
  let state = initial;
  const turns = [];
  for (const m of invert(scramble).split(" ")) {
    state = apply(m, state);
    expect(tracker.observe(Array(27).fill("?"), 1).clear).toBe(false);
    tracker.observe(read(sample(state)), 2);
    turns.push(tracker.observe(read(sample(state)), 3).turn?.move);
  }
  expect(turns.join(" ")).toBe(invert(scramble));
});
it("refuses coincident corners and indistinguishable calibration colors", () => {
  expect(() => samplingGrid(Array(12).fill({ x: 0.3, y: 0.3 }))).toThrow();
  expect(() =>
    calibrate(apply("R U F2 L D B"), Array(27).fill(colors[0])),
  ).toThrow();
});
