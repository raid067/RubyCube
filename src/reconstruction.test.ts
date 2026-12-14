import { test, expect } from "vitest";
import { reconstruct, readReplay } from "./reconstruction";
import { invert } from "./cube";
test("skipped phases use zero and AUF completes PLL", () => {
  const m = reconstruct("U", "U'");
  expect(m.complete).toBe(true);
  expect(m.boundaries).toEqual([0, 0, 0]);
});
test("an undo returns to the same position and the final turn completes all layers", () => {
  const setup = "F U R";
  const m = reconstruct(setup, "B B' " + invert(setup));
  expect(m.loops).toContainEqual({ start: 0, end: 2 });
  expect(m.boundaries).toEqual([5, 5, 5]);
});
test("a PLL algorithm can temporarily break completed layers", () => {
  const pll = "R U R' U' R' F R2 U' R' U' R U R' F'";
  expect(reconstruct(invert(pll), pll).boundaries).toEqual([0, 0, 0]);
});
test("replay links reject bad timing and preserve actual turn times", () => {
  const p = new URLSearchParams({
    scramble: "R",
    moves: "R'",
    ms: "500",
    times: "500",
  });
  expect(readReplay(p).turnTimes).toEqual([500]);
  p.set("times", "700");
  expect(() => readReplay(p)).toThrow();
});
