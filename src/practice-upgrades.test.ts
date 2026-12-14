import { expect, test } from "vitest";
import { apply, scramble } from "./cube";
import { optimalCross, crossComplete, crossCase } from "./cross";
import { readCsTimer } from "./cstimer";
test("finds a shortest cross and matches all four side stickers", () => {
  expect(optimalCross("")).toEqual([]);
  expect(optimalCross("F")).toEqual(["F'"]);
  expect(crossComplete(apply("D"))).toBe(false);
  for (let i = 0; i < 16; i++) {
    const s = scramble(),
      moves = optimalCross(s);
    expect(moves.length).toBeLessThanOrEqual(8);
    expect(crossComplete(apply(s + " " + moves.join(" ")))).toBe(true);
  }
  const easy = crossCase("easy");
  expect(easy.solution.length).toBeGreaterThan(0);
  expect(easy.solution.length).toBeLessThanOrEqual(4);
});
test("imports times, penalties and sessions once; skips unsupported puzzles", () => {
  const file = JSON.stringify({
    session1: [[[2000, 15420], "R U", "nice", 1730000000]],
    session2: [[[0, 1450], "R U", "", 1730000001]],
    properties: {
      sessionData: JSON.stringify({
        1: { name: "Practice" },
        2: { opt: { scrType: "222so" } },
      }),
    },
  });
  const result = readCsTimer(file, []);
  expect(result.imported[0]).toMatchObject({
    ms: 15420,
    penalty: "+2",
    notes: "nice",
    review: { session: "csTimer · Practice" },
  });
  expect(result.skipped).toBe(1);
  expect(readCsTimer(file, result.imported)).toMatchObject({
    imported: [],
    duplicate: 1,
  });
});
