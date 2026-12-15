import { apply, faces } from "./cube";
export type Point = { x: number; y: number };
export type RGB = [number, number, number];
export type TimedTurn = { move: string; ms: number };
export const viewFaces = ["U", "F", "R"];
const indices = viewFaces.flatMap((f) =>
  Array.from({ length: 9 }, (_, i) => faces.indexOf(f) * 9 + i),
);
const moves = Array.from("URFDLBxyz").flatMap((f) => [f, f + "'", f + "2"]);
export function samplingGrid(points: Point[]) {
  if (points.length !== 12)
    throw Error("Mark four corners on each of the three faces.");
  return viewFaces.flatMap((_, face) => {
    const [a, b, c, d] = points.slice(face * 4, face * 4 + 4);
    const corners = [a, b, c, d];
    const turns = corners.map((p, i) => {
      const q = corners[(i + 1) % 4],
        r = corners[(i + 2) % 4];
      return (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
    });
    if (!turns.every((v) => v > 0.001) && !turns.every((v) => v < -0.001))
      throw Error(
        "A face outline overlaps itself or is too small. Mark the corners in order.",
      );
    const dx = b.x - c.x,
      dy = b.y - c.y,
      ex = d.x - c.x,
      ey = d.y - c.y;
    const sx = a.x - b.x + c.x - d.x,
      sy = a.y - b.y + c.y - d.y;
    const det = dx * ey - ex * dy,
      g = (sx * ey - ex * sy) / det,
      h = (dx * sy - sx * dy) / det;
    return Array.from({ length: 9 }, (_, i) => {
      const u = ((i % 3) + 0.5) / 3,
        v = (Math.floor(i / 3) + 0.5) / 3,
        w = 1 + g * u + h * v;
      return {
        x: (a.x + (b.x * (1 + g) - a.x) * u + (d.x * (1 + h) - a.x) * v) / w,
        y: (a.y + (b.y * (1 + g) - a.y) * u + (d.y * (1 + h) - a.y) * v) / w,
      };
    });
  });
}
export function readPixels(frame: ImageData, grid: Point[]): RGB[] {
  return grid.map((p) => {
    const x = Math.round(p.x * (frame.width - 1)),
      y = Math.round(p.y * (frame.height - 1));
    const rgb = [0, 1, 2].map(
      (channel) =>
        [-1, 0, 1]
          .flatMap((dx) =>
            [-1, 0, 1].map(
              (dy) =>
                frame.data[
                  4 *
                    (Math.max(0, Math.min(frame.height - 1, y + dy)) *
                      frame.width +
                      Math.max(0, Math.min(frame.width - 1, x + dx))) +
                    channel
                ],
            ),
          )
          .sort((a, b) => a - b)[4],
    );
    return rgb as RGB;
  });
}
function color(rgb: RGB) {
  const scale = Math.max(...rgb, 1);
  return [...rgb.map((c) => c / scale), scale / 510];
}
function distance(a: number[], b: number[]) {
  return a.reduce((n, c, i) => n + (c - b[i]) ** 2, 0);
}
export function calibrate(initial: string, pixels: RGB[]) {
  const palette = Array.from(faces, (face) => {
    const values = pixels
      .filter((_, i) => initial[indices[i]] === face)
      .map(color);
    return values.length
      ? [0, 1, 2, 3].map(
          (c) =>
            values.map((v) => v[c]).sort((a, b) => a - b)[
              Math.floor(values.length / 2)
            ],
        )
      : null;
  });
  if (palette.some((x) => !x))
    throw Error(
      "The three visible faces need to show all six colors in the starting scramble.",
    );
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < i; j++)
      if (distance(palette[i]!, palette[j]!) < 0.014)
        throw Error(
          "Two sticker colors look alike. Check the scramble, corners and lighting.",
        );
  const classify = (samples: RGB[]) =>
    samples.map((sample) => {
      const v = color(sample),
        rank = palette
          .map((p, i) => ({ i, d: distance(v, p!) }))
          .sort((a, b) => a.d - b.d);
      return rank[0].d < 0.15 && rank[1].d - rank[0].d > 0.008
        ? faces[rank[0].i]
        : "?";
    });
  if (classify(pixels).filter((f, i) => f === initial[indices[i]]).length < 25)
    throw Error(
      "Starting stickers disagree with the scramble. Check the cube orientation and marked corners.",
    );
  return classify;
}
export function turnTracker(initial: string) {
  let state = initial,
    pending = "",
    since = 0;
  const options = (s: string) =>
    ["", ...moves].map((move) => ({ move, state: apply(move, s) }));
  let choices = options(state);
  return {
    observe(colors: string[], ms: number) {
      const ranked = choices
        .map((option) => ({
          ...option,
          miss: indices.reduce(
            (n, j, i) =>
              n + Number(colors[i] !== "?" && colors[i] !== option.state[j]),
            0,
          ),
        }))
        .sort((a, b) => a.miss - b.miss);
      const best = ranked[0];
      if (
        colors.filter((c) => c !== "?").length < 21 ||
        best.miss > 2 ||
        ranked[1].miss - best.miss < 2
      ) {
        pending = "";
        return { clear: false };
      }
      if (!best.move) {
        pending = "";
        return { clear: true };
      }
      if (pending !== best.move) {
        pending = best.move;
        since = ms;
        return { clear: true };
      }
      state = best.state;
      choices = options(state);
      pending = "";
      return { clear: true, turn: { move: best.move, ms: since } };
    },
  };
}
