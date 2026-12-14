export const faces = "URFDLB";
export const solved = Array.from(faces, (f) => f.repeat(9)).join("");
// Coordinates point right, up and toward the observer.
export const normals = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 1],
  [0, -1, 0],
  [-1, 0, 0],
  [0, 0, -1],
];
export const slots = Array.from(solved, (f, i) => {
  const x = (i % 3) - 1,
    y = 1 - Math.floor((i % 9) / 3),
    k = faces.indexOf(f);
  return [
    [
      [x, 1, -y],
      [1, y, -x],
      [x, y, 1],
      [x, -1, y],
      [-1, y, x],
      [-x, y, -1],
    ][k],
    normals[k],
  ];
});
export function parse(s: string) {
  const tokens = s
    .trim()
    .replace(/[’′]/g, "'")
    .replace(/([URFDLB])w/g, (_, f) => f.toLowerCase())
    .split(/\s+/)
    .filter(Boolean);
  for (const t of tokens)
    if (!/^[URFDLBMESxyzurfdlb]['2]?$/.test(t))
      throw Error("Unknown move “" + t + "”. Separate turns with spaces.");
  return tokens;
}
export const format = (s: string) => parse(s).join(" ");
const amount = (m: string) => (m.endsWith("'") ? 3 : m.endsWith("2") ? 2 : 1);
const token = (f: string, n: number) => f + ["", "", "2", "'"][n % 4];
export const invert = (s: string) =>
  parse(s)
    .reverse()
    .map((m) => token(m[0], 4 - amount(m)))
    .join(" ");
export function simplify(s: string) {
  const stack: string[] = [];
  for (const m of parse(s)) {
    if (stack.at(-1)?.[0] !== m[0]) stack.push(m);
    else {
      const n = (amount(stack.pop()!) + amount(m)) % 4;
      if (n) stack.push(token(m[0], n));
    }
  }
  return stack.join(" ");
}
const permutations = new Map<string, number[]>();
function turn(f: string) {
  if (permutations.has(f)) return permutations.get(f)!;
  const base = "LDFRUF"["MESxyz".indexOf(f)] || f.toUpperCase();
  const normal = normals[faces.indexOf(base)],
    a = normal.findIndex(Boolean),
    b = (a + 1) % 3,
    c = (a + 2) % 3,
    d = normal[a];
  function rotate(v: number[]) {
    const r = v.slice();
    r[b] = d * v[c];
    r[c] = -d * v[b];
    return r;
  }
  const p = slots.map(([v, n], i) => {
    const layer = v[a] * d;
    if (
      /[xyz]/.test(f) ||
      (/[MES]/.test(f)
        ? layer === 0
        : layer === 1 || (f !== base && layer === 0))
    ) {
      const key = [rotate(v), rotate(n)].join();
      return slots.findIndex((s) => s.join() === key);
    }
    return i;
  });
  permutations.set(f, p);
  return p;
}
export function apply(s: string, state = solved) {
  for (const m of parse(s)) {
    const p = turn(m[0]);
    for (let j = 0; j < amount(m); j++) {
      const next: string[] = [];
      p.forEach((k, i) => (next[k] = state[i]));
      state = next.join("");
    }
  }
  return state;
}
export const isSolved = (s: string) =>
  s.length === 54 &&
  new Set(Array.from(faces, (_, i) => s[i * 9 + 4])).size === 6 &&
  Array.from(s, (f, i) => s[9 * Math.floor(i / 9)] === f).every(Boolean);
export function counts(s: string) {
  const all = parse(s),
    moves = all.filter((m) => !/[xyz]/.test(m));
  const cost = (m: string) => (/[MES]/.test(m) ? 2 : 1);
  return {
    moves: all.length,
    htm: moves.reduce((n, m) => n + cost(m), 0),
    qtm: moves.reduce((n, m) => n + cost(m) * (amount(m) === 2 ? 2 : 1), 0),
  };
}
export function scramble() {
  const out: string[] = [];
  while (out.length < 20) {
    const i = Math.floor(Math.random() * 6);
    if (out.length && faces.indexOf(out.at(-1)![0]) % 3 === i % 3) continue;
    out.push(token(faces[i], 1 + Math.floor(3 * Math.random())));
  }
  return out.join(" ");
}
