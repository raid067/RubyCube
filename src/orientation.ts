import { apply, faces } from "./cube";
import { colors } from "./vision";
import { useStudio } from "./store";

const paint = [
  "#f3f7ff",
  "#ff334f",
  "#10d99a",
  "#ffda41",
  "#ff8638",
  "#347bff",
];
const flip = [3, 4, 2, 0, 1, 5];
const white = { palette: paint, colors, yellow: false };
const yellow = {
  palette: flip.map((i) => paint[i]),
  colors: flip.map((i) => colors[i]),
  yellow: true,
};
export const orientation = (yellowTop = true) => (yellowTop ? yellow : white);
export function useOrientation() {
  return orientation(useStudio((s) => s.yellowTop));
}
// The classifier labels physical colors in the original white-up frame.
export function colorLetter(c: string, yellowTop: boolean) {
  return yellowTop ? faces[flip[faces.indexOf(c)]] : c;
}
// Keep saved scans in the original frame. A half rotation about F/B and
// relabeling the colors is its own inverse, including row/column ordering.
export function changeFrame(s: string, yellowTop: boolean) {
  return yellowTop
    ? Array.from(apply("z2", s), (c) => colorLetter(c, true)).join("")
    : s;
}
