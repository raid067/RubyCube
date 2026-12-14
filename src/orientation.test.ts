import { test, expect } from "vitest";
import { apply, faces, solved } from "./cube";
import { validate } from "./validation";
import { orientation, changeFrame, colorLetter } from "./orientation";
import { drills, goal, setup } from "./drills";
import { backupJSON, readBackup } from "./backup";
test("physical yellow top keeps green front and orange right", () => {
  expect(orientation().colors).toEqual([
    "yellow",
    "orange",
    "green",
    "white",
    "red",
    "blue",
  ]);
  expect(Array.from(faces, (c) => colorLetter(c, true)).join("")).toBe(
    "DLFURB",
  );
  expect(changeFrame(solved, true)).toBe(solved);
  expect(changeFrame(apply("R"), true)).toBe(apply("L"));
  expect(changeFrame(apply("U"), true)).toBe(apply("D"));
  expect(changeFrame(apply("F"), true)).toBe(apply("F"));
  const scan = apply("U B2 F' R L2");
  validate(changeFrame(scan, true));
  expect(changeFrame(changeFrame(scan, true), true)).toBe(scan);
});
test("all six exercises have valid unsolved starts and working goals", () => {
  drills.forEach(([, m], i) => {
    const s = setup(i);
    validate(s);
    expect(goal(s, i)).toBe(false);
    expect(goal(apply(m, s), i)).toBe(true);
    expect(goal(apply("D"), i)).toBe(false);
  });
});
test("new preferences survive backup and old snapshots preserve white top", () => {
  const old = { history: [], sequence: "U", blue: false, inspection: false };
  expect(readBackup(JSON.stringify(old)).yellowTop).toBe(false);
  expect(
    readBackup(backupJSON({ ...old, yellowTop: true, drills: [0, 2] })),
  ).toMatchObject({ yellowTop: true, drills: [0, 2] });
});
