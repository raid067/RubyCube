import { test, expect } from "vitest";
import { library, mastery } from "./training";
import { lessons } from "./lessons";
import { apply, invert, solved } from "./cube";
import { validate } from "./validation";
test("case sets restore a valid last layer", () => {
  expect(lessons.length).toBe(24);
  for (const [name, n] of Object.entries({
    OLL: 57,
    PLL: 21,
    COLL: 42,
    ZBLL: 493,
  }))
    expect(library.filter((a) => a.group === name)).toHaveLength(n);
  for (const a of library) {
    const state = apply(invert(a.moves));
    validate(state);
    expect(apply(a.moves, state)).toBe(solved);
    if (["OLL", "PLL", "COLL", "ZBLL"].includes(a.group))
      for (let i = 9; i < 54; i++)
        if (i % 9 > 2 || Math.floor(i / 9) === 3)
          expect(state[i]).toBe(solved[i]);
  }
}, 30000);
test("mastery and review intervals", () => {
  expect(mastery([]).label).toBe("New");
  expect(
    mastery([
      { name: "test", ok: false, at: 100, recognition: 10, execution: 20 },
    ]).due,
  ).toBe(60100);
  for (const lesson of lessons) validate(apply(lesson[2]));
});
