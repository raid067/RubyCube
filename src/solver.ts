import Cube from "../vendor/solve.js";
import { validate, verify } from "./validation.ts";
import { isSolved } from "./cube.ts";
let initialized = false;
export function solve(state: string) {
  const { normalized } = validate(state);
  if (isSolved(state)) return "";
  if (!initialized) {
    Cube.initSolver();
    initialized = true;
  }
  return verify(state, Cube.fromString(normalized).solve());
}
