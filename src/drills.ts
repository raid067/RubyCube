import { apply, invert, solved } from "./cube";
export const drills = [
  [
    "Line",
    "F R U R' U' F'",
    "Hold the line horizontally across the center. Ignore the corners.",
  ],
  [
    "L shape",
    "F U R U' R' F'",
    "Point the two matching edge stickers to the back and left.",
  ],
  [
    "Dot",
    "F R U R' U' F' U2 F U R U' R' F'",
    "Start with no matching top edges. After the first six turns, use U2 to line up the L.",
  ],
  [
    "Sune",
    "R U R' U R U2 R'",
    "The only matching top corner is at the front left. Look for another top-color sticker on the front right.",
  ],
  [
    "Anti-Sune",
    "R U2 R' U' R U' R'",
    "The only matching top corner is at the back right. Check the front left sticker before starting.",
  ],
  [
    "Pi shape",
    "R U2 R2 U' R2 U' R2 U2 R",
    "Look for a cross and two top-color stickers on the left face. Keep that pair on your left.",
  ],
];
export function setup(i: number) {
  return apply(invert(drills[i][1]));
}
export function goal(state: string, i: number) {
  const lowerIntact = Array.from(state).every(
    (c, n) => n < 9 || (!(n >= 27 && n < 36) && n % 9 < 3) || c === solved[n],
  );
  return (
    lowerIntact &&
    (i < 3
      ? [1, 3, 4, 5, 7].every((k) => state[k] === "U")
      : state.startsWith("UUUUUUUUU"))
  );
}
