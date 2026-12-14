import { slots, faces, solved, apply, isSolved, format } from "./cube";
const centers = (s: string) =>
  Array.from(faces, (_, i) => s[9 * i + 4]).join("");
const orientations = new Set<string>();
for (let x = 0; x < 4; x++)
  for (let y = 0; y < 4; y++)
    for (let z = 0; z < 4; z++)
      orientations.add(
        centers(apply("x ".repeat(x) + "y ".repeat(y) + "z ".repeat(z))),
      );
// Order each corner cyclically starting at its vertical sticker.
// Edges start with U/D, or F/B on the middle layer.
const pieces = new Map<string, number[]>();
slots.forEach(([p], i) => {
  const k = p.join();
  if (!pieces.has(k)) pieces.set(k, []);
  pieces.get(k)!.push(i);
});
for (const indices of pieces.values()) {
  const [x, y, z] = slots[indices[0]][0];
  const axes =
    x * y * z < 0 ? [1, 2, 0] : indices.length === 3 ? [1, 0, 2] : [1, 2, 0];
  const rank = (i: number) => axes.findIndex((a) => slots[i][1][a]);
  indices.sort((a, b) => rank(a) - rank(b));
}
function decode(state: string, size: number) {
  const kind = size === 3 ? "corner" : "edge";
  const groups = [...pieces.values()].filter((p) => p.length === size);
  const read = (s: string, g: number[]) => g.map((i) => s[i]).join("");
  const ids = groups.map((g) => read(solved, g));
  const order: number[] = [],
    orientation: number[] = [];
  let parity = 0;
  for (const g of groups) {
    const colors = read(state, g);
    const offset = Array.from(colors, (_, i) => i).find((i) =>
      ids.includes(colors.slice(i) + colors.slice(0, i)),
    );
    if (offset === undefined)
      throw Error(
        "Impossible " +
          kind +
          " at " +
          read(solved, g) +
          ". Check the sticker order and face orientation.",
      );
    const id = ids.indexOf(colors.slice(offset) + colors.slice(0, offset));
    if (order.includes(id))
      throw Error(
        "Duplicate " +
          kind +
          " " +
          ids[id] +
          ". Check both pieces with these colors.",
      );
    parity ^= order.filter((i) => i > id).length % 2;
    order.push(id);
    orientation.push(offset);
  }
  if (orientation.reduce((a, b) => a + b, 0) % size)
    throw Error(
      size === 3
        ? "Corner twist detected. Check the order of the three stickers on each corner."
        : "An edge appears flipped. Check both stickers on each edge.",
    );
  return { order, orientation, parity };
}
export function validate(state: string) {
  if (!/^[URFDLB]{54}$/.test(state))
    throw Error("Enter 54 stickers using U R F D L B.");
  const c = centers(state);
  if (!orientations.has(c))
    throw Error(
      "Check the six centers. They must match a rotation of the standard color scheme.",
    );
  for (const f of faces)
    if (state.split(f).length !== 10)
      throw Error(
        "Expected nine " +
          f +
          " stickers. Check the highlighted color in your entry.",
      );
  const normalized = Array.from(state, (f) => faces[c.indexOf(f)]).join("");
  const corners = decode(normalized, 3),
    edges = decode(normalized, 2);
  if (corners.parity !== edges.parity)
    throw Error("Impossible swap. Check for two exchanged edges or corners.");
  return { normalized, corners, edges };
}
export function verify(state: string, moves: string) {
  validate(state);
  const result = format(moves);
  if (!isSolved(apply(result, state)))
    throw Error("Solution verification failed. Check your input and retry.");
  return result;
}
