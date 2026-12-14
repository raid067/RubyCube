import { test, expect } from "vitest";
import { apply, solved, scramble, isSolved } from "./cube";
import { validate, verify } from "./validation";
import { solve } from "./solver";
function cycle(...indices: number[]) {
  const a = [...solved];
  indices.forEach((i, j) => (a[i] = solved[indices[(j + 1) % indices.length]]));
  return a.join("");
}
test("invalid states", () => {
  expect(() => validate(cycle(5, 10))).toThrow(/flipped/);
  expect(() => validate(cycle(8, 9, 20))).toThrow(/twist/);
  expect(() => validate(cycle(10, 19))).toThrow(/swap/);
  expect(() => validate(cycle(4, 13))).toThrow(/centers/);
  expect(() => validate("U".repeat(54))).toThrow();
  expect(() => verify(apply("U"), "R")).toThrow(/verification/);
});
test("physical scrambles", () => {
  for (let i = 0; i < 120; i++) validate(apply(scramble() + " M E S x r u b"));
});
test("two phase replay", () => {
  for (const s of [
    "",
    "R",
    "F R U R' U' F'",
    "M E z r U2",
    scramble(),
    scramble(),
  ]) {
    const state = apply(s);
    expect(isSolved(apply(solve(state), state))).toBe(true);
  }
}, 60000);
