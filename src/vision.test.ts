import { test, expect } from "vitest";
import { sample, classify, projector } from "./vision";
test("lighting and sticker colors", () => {
  expect(
    [
      [250, 250, 250],
      [240, 5, 10],
      [0, 180, 0],
      [255, 245, 10],
      [255, 105, 0],
      [0, 50, 255],
    ]
      .map(([r, g, b]) => classify(r, g, b).letter)
      .join(""),
  ).toBe("URFDLB");
  expect(classify(12, 8, 7).confidence).toBeLessThan(20);
});
test("projective grid extraction", () => {
  const project = projector([
    [10, 0],
    [90, 5],
    [100, 90],
    [15, 100],
  ]);
  expect(project(1, 1)[0]).toBeCloseTo(100);
  const data = new Uint8ClampedArray(40000).fill(255);
  expect(
    sample({ width: 100, height: 100, data } as ImageData, [
      [10, 0],
      [90, 5],
      [100, 90],
      [15, 100],
    ])
      .map((r) => r.letter)
      .join(""),
  ).toBe("UUUUUUUUU");
  expect(() =>
    projector([
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0],
    ]),
  ).toThrow();
});
