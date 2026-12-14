import { apply, faces, invert, parse, scramble, slots, solved } from "./cube";

const edges = slots.flatMap(([p], i) =>
  p.filter(Boolean).length === 2 ? [i] : [],
);
const target = [28, 30, 32, 34].map((i) => edges.indexOf(i));
export const crossTurns = Array.from(faces).flatMap((f) => [
  f,
  f + "'",
  f + "2",
]);
const identity = Array.from(slots, (_, i) => String.fromCharCode(65 + i)).join(
  "",
);
const permutations = crossTurns.map((move) => {
  const result = apply(move, identity);
  return edges.map((i) => edges.indexOf(result.indexOf(identity[i])));
});
const base = edges.length;
const encode = (positions: number[]) =>
  positions.reduce((code, i) => base * code + i, 0);
const goal = encode(target);
const turnsBack = crossTurns.map(
  (move) => crossTurns.indexOf(invert(move)) + 1,
);
function transform(code: number, p: number[]) {
  let next = 0;
  for (let place = 1, n = 0; n < 4; n++, place *= base) {
    next += p[code % base] * place;
    code = Math.floor(code / base);
  }
  return next;
}
let routes: Uint8Array | undefined;
function table() {
  if (routes) return routes;
  const nextTurn = new Uint8Array(base ** 4);
  const queue = new Int32Array(base ** 4);
  nextTurn[goal] = 255;
  queue[0] = goal;
  let size = 1;
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < permutations.length; j++) {
      const next = transform(queue[i], permutations[j]);
      if (nextTurn[next]) continue;
      nextTurn[next] = turnsBack[j];
      queue[size++] = next;
    }
  }
  routes = nextTurn;
  return nextTurn;
}
export function optimalCross(sequence: string) {
  let code = goal;
  for (const move of parse(sequence)) {
    const p = permutations[crossTurns.indexOf(move)];
    if (!p) throw Error("Cross practice uses outer face turns.");
    code = transform(code, p);
  }
  const path: string[] = [];
  const nextTurn = table();
  while (code !== goal) {
    const step = nextTurn[code] - 1;
    if (step < 0) throw Error("No cross route found.");
    path.push(crossTurns[step]);
    code = transform(code, permutations[step]);
  }
  return path;
}
const crossStickers = [28, 30, 32, 34, 16, 25, 43, 52];
export function crossComplete(state: string) {
  return crossStickers.every((i) => state[i] === solved[i]);
}
export function crossCase(level: "any" | "easy" | "hard") {
  for (let attempt = 0; attempt < 500; attempt++) {
    const sequence = scramble();
    const solution = optimalCross(sequence);
    if (solution.length < 1) continue;
    if (level === "easy" && solution.length > 4) continue;
    if (level === "hard" && solution.length < 7) continue;
    return { sequence, solution };
  }
  throw Error("No match found. Try again or choose another difficulty.");
}
