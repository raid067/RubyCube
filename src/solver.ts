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

export function randomStateScramble(day?: string) {
  if (!initialized) {
    Cube.initSolver();
    initialized = true;
  }
  const original = Math.random;
  if (day) {
    let seed = Number(day.replace(/-/g, "")) >>> 0;
    Math.random = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  try {
    let moves = "";
    do {
      moves = Cube.scramble();
    } while (moves.split(" ").length < 2);
    return moves;
  } finally {
    Math.random = original;
  }
}
