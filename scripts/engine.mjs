import { solve } from "../src/solver.ts";
import { validate, verify } from "../src/validation.ts";
import { counts, parse } from "../src/cube.ts";
import { readFileSync } from "node:fs";
const { action, state, moves, ms } = JSON.parse(readFileSync(0, "utf8"));
try {
  if (action === "analyze") {
    const numbers = counts(moves);
    console.log(
      JSON.stringify({
        ...numbers,
        tps: (numbers.htm * 1000) / ms,
        rotations: parse(moves).filter((m) => /^[xyz]/.test(m)).length,
        source: "manual",
      }),
    );
  } else {
    const model = validate(state);
    if (action === "validate") console.log(JSON.stringify(model));
    else {
      const result = action === "verify" ? verify(state, moves) : solve(state);
      console.log(
        JSON.stringify({
          ...counts(result),
          moveCount: counts(result).moves,
          moves: result,
          verified: true,
        }),
      );
    }
  }
} catch (e) {
  console.log(JSON.stringify({ error: e.message }));
}
