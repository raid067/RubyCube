import { faces } from "./cube";
export type Point = [number, number];
export const colors = ["white", "red", "green", "yellow", "orange", "blue"];
export function classify(r: number, g: number, b: number) {
  const max = Math.max(r, g, b),
    delta = max - Math.min(r, g, b),
    s = delta / (max || 1);
  const hue =
    (360 +
      60 *
        (max === r
          ? (g - b) / (delta || 1)
          : max === g
            ? 2 + (b - r) / (delta || 1)
            : 4 + (r - g) / (delta || 1))) %
    360;
  const scores = [0, 0, 126, 56, 25, 225].map((h, i) => {
    const diff = Math.abs(hue - h);
    return i === 0
      ? s * 2.6
      : Math.min(diff, 360 - diff) / [1, 20, 52, 27, 21, 55][i] +
          Math.max(0, 0.55 - s) * 3;
  });
  const order = [0, 1, 2, 3, 4, 5].sort((a, b) => scores[a] - scores[b]);
  const confidence = Math.round(
    (100 *
      Math.min(1, max / 145) *
      Math.min(1, scores[order[1]] - scores[order[0]])) /
      (1 + scores[order[0]] * 0.5),
  );
  return {
    letter: faces[order[0]],
    other: colors[order[1]],
    confidence,
    dark: max < 85,
  };
}
// Project the unit square onto a quadrilateral, ordered clockwise from top left.
export function projector([[a, b], [c, d], [e, f], [g, h]]: Point[]) {
  const x = c - e,
    y = d - f,
    z = g - e,
    w = h - f,
    p = a - c + e - g,
    q = b - d + f - h,
    det = x * w - y * z;
  if (Math.abs(det) < 100)
    throw Error("Corners too close. Align the face again.");
  const u = (p * w - q * z) / det,
    v = (x * q - y * p) / det;
  if (Math.min(1 + u, 1 + v, 1 + u + v) <= 0)
    throw Error("Mark all four corners clockwise.");
  return (i: number, j: number): Point => [
    (a + (c - a + c * u) * i + (g - a + g * v) * j) / (1 + u * i + v * j),
    (b + (d - b + d * u) * i + (h - b + h * v) * j) / (1 + u * i + v * j),
  ];
}
export function sample(image: ImageData, points: Point[]) {
  const project = projector(points);
  return Array.from({ length: 9 }, (_, k) => {
    const channels: number[][] = [[], [], []];
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        const [x, y] = project(
          ((k % 3) + 0.5 + i * 0.055) / 3,
          (Math.floor(k / 3) + 0.5 + j * 0.055) / 3,
        );
        if (x < 0 || y < 0 || x >= image.width || y >= image.height)
          throw Error("Keep the whole face inside the frame.");
        channels.forEach((c, n) =>
          c.push(
            image.data[4 * (Math.floor(y) * image.width + Math.floor(x)) + n],
          ),
        );
      }
    const median = channels.map((c) => c.sort((a, b) => a - b)[24]);
    const result = classify(median[0], median[1], median[2]);
    if (channels.some((c) => c[40] - c[8] > 55))
      result.confidence = Math.min(35, result.confidence);
    return result;
  });
}

// Estimate four borders near the guide by fitting high-contrast scan lines.
// Require two internal grid separators per axis before accepting a candidate.
export function locate(image: ImageData): Point[] | null {
  const score = (axis: number, a: number, b: number) => {
    let sum = 0;
    for (let t = 78; t <= 402; t += 6) {
      const line = Math.round(a + ((b - a) * (t - 48)) / 384);
      const index = 4 * (axis ? t * 480 + line : line * 480 + t),
        step = (axis ? 1 : 480) * 12;
      let contrast = 0;
      for (let c = 0; c < 3; c++)
        contrast = Math.max(
          contrast,
          Math.abs(image.data[index - step + c] - image.data[index + step + c]),
        );
      sum += Math.min(contrast, 100);
    }
    return sum / 55;
  };
  const borders: number[][] = [];
  for (const axis of [0, 1]) {
    for (const k of [176, 304]) {
      let grid = 0;
      for (let d = -35; d <= 35; d += 3)
        grid = Math.max(grid, score(axis, k + d, k + d));
      if (grid < 16) return null;
    }
    for (const base of [48, 432]) {
      let best = 24,
        line: number[] = [];
      for (let a = base - 40; a <= base + 40; a += 4)
        for (let b = base - 40; b <= base + 40; b += 4) {
          const strength =
            score(axis, a, b) - 0.1 * (Math.abs(a - base) + Math.abs(b - base));
          if (strength > best) {
            line = [a, b];
            best = strength;
          }
        }
      if (!line.length) return null;
      borders.push(line);
    }
  }
  const intersect = (i: number, j: number): Point => {
    const [a, b] = borders[i],
      [c, d] = borders[j],
      m = (b - a) / 384,
      n = (d - c) / 384;
    const x = (c + n * (a - 48 - 48 * m)) / (1 - n * m);
    return [x, a + (x - 48) * m];
  };
  return [intersect(0, 2), intersect(0, 3), intersect(1, 3), intersect(1, 2)];
}
