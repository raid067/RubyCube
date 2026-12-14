import Cube from "../vendor/solve.js";
import { writeFileSync } from "node:fs";
Cube.initSolver();
const four = [0, 1, 2, 3];
const perm = (a) =>
  a.length
    ? a.flatMap((i) => perm(a.filter((x) => x !== i)).map((p) => [i, ...p]))
    : [[]];
const parity = (a) =>
  a.reduce((n, x, i) => n + a.slice(i + 1).filter((y) => x > y).length, 0) % 2;
const permutations = perm(four);
const cases = [];
function generate(group, orientations, perms, expected) {
  const seen = new Set();
  for (const [co, eo] of orientations)
    for (const [cp, ep] of perms) {
      const key = four
        .flatMap((i) =>
          four.map((j) =>
            [
              ...four.map((k) => co[(k + i) % 4]),
              ...four.map((k) => eo[(k + i) % 4]),
              ...(group === "OLL"
                ? []
                : four.map((k) => (cp[(k + i) % 4] + j) % 4)),
              ...(["OLL", "COLL"].includes(group)
                ? []
                : four.map((k) => (ep[(k + i) % 4] + j) % 4)),
            ].join(""),
          ),
        )
        .sort()[0];
      if (seen.has(key)) continue;
      seen.add(key);
      if (seen.size === 1) continue;
      const cube = new Cube();
      for (const k of four) {
        cube.co[k] = co[k];
        cube.eo[k] = eo[k];
        cube.cp[k] = cp[k];
        cube.ep[k] = ep[k];
      }
      const moves = cube.solve();
      if (!cube.move(moves).isSolved()) throw Error("Replay failed");
      cases.push({
        name: group + " · " + String(seen.size - 1).padStart(2, "0"),
        moves,
        group,
      });
    }
  if (seen.size - 1 !== expected) throw Error(group + " " + seen.size);
  console.log(group, expected);
}
const orientations = [];
for (let n = 0; n < 27; n++)
  for (let k = 0; k < 8; k++) {
    const co = [n % 3, Math.floor(n / 3) % 3, Math.floor(n / 9)],
      eo = [k % 2, (k >> 1) % 2, k >> 2];
    co.push((9 - co[0] - co[1] - co[2]) % 3);
    eo.push((eo[0] + eo[1] + eo[2]) % 2);
    orientations.push([co, eo]);
  }
const perms = permutations.flatMap((cp) =>
  permutations.filter((ep) => parity(ep) === parity(cp)).map((ep) => [cp, ep]),
);
generate("OLL", orientations, [[four, four]], 57);
generate("PLL", orientations.slice(0, 1), perms, 21);
generate(
  "COLL",
  orientations.filter((_, i) => i % 8 === 0),
  perms,
  42,
);
generate(
  "ZBLL",
  orientations.filter((_, i) => i % 8 === 0),
  perms,
  493,
);
writeFileSync("src/cases.json", JSON.stringify(cases, null, 2));
