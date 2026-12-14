import cases from "./cases.json";
export type Algorithm = { name: string; moves: string; group: string };
export type Attempt = {
  name: string;
  at: number;
  recognition: number;
  execution: number;
  ok: boolean;
};
const starters = [
  ["Right slot insertion", "U R U' R'", "F2L"],
  ["Left slot insertion", "U' L' U L", "F2L"],
  ["Sune", "R U R' U R U2 R'", "2-look OLL"],
  ["Anti-Sune", "R U2 R' U' R U' R'", "2-look OLL"],
  ["Line", "F R U R' U' F'", "2-look OLL"],
  ["T perm", "R U R' U' R' F R2 U' R' U' R U R' F'", "2-look PLL"],
  ["Ua", "R U' R U R U R U' R' U' R2", "2-look PLL"],
  ["H perm", "M2 U M2 U2 M2 U M2", "2-look PLL"],
  ["Simple insertion", "U R U' R'", "Winter Variation"],
].map(([name, moves, group]) => ({ name, moves, group }));
export const library: Algorithm[] = [
  ...starters,
  ...cases,
  ...cases
    .filter((c) => c.group === "COLL")
    .map((c) => ({ ...c, group: "CLL", name: c.name.replace("COLL", "CLL") })),
];
export function mastery(a: Attempt[]) {
  const correct = a.filter((x) => x.ok);
  const accuracy = correct.length / (a.length || 1);
  const mean =
    correct.reduce((n, x) => n + x.execution, 0) / (correct.length || 1);
  const level = !a.length
    ? 0
    : correct.length < 3 || accuracy < 0.65
      ? 1
      : correct.length < 6 || accuracy < 0.8
        ? 2
        : accuracy < 0.9 || mean > 4000
          ? 3
          : correct.length < 15 || mean > 2500
            ? 4
            : 5;
  return {
    accuracy,
    mean,
    level,
    label: ["New", "Learning", "Familiar", "Reliable", "Fast", "Mastered"][
      level
    ],
    best: correct.length
      ? Math.min(...correct.map((x) => x.execution))
      : undefined,
    due: a.length
      ? a[0].at + (a[0].ok ? [0, 1, 3, 7, 14, 30][level] * 86400000 : 60000)
      : 0,
  };
}
export function weakest(a: Attempt[]) {
  return [...new Set(a.map((x) => x.name))]
    .map((name) => ({ name, ...mastery(a.filter((x) => x.name === name)) }))
    .sort((x, y) => x.accuracy - y.accuracy || y.mean - x.mean)[0];
}
