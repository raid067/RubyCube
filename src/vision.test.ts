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
import { locate } from "./vision";
test("detect borders and reject blank captures", () => {
  const image = {
    width: 480,
    height: 480,
    data: new Uint8ClampedArray(480 * 480 * 4),
  } as ImageData;
  expect(locate(image)).toBeNull();
  for (let i = 48; i < 432; i++)
    for (let j = 48; j < 432; j++)
      if ((i - 48) % 128 > 7 && (j - 48) % 128 > 7)
        image.data[4 * (480 * i + j)] = 255;
  const result = locate(image);
  expect(result?.length).toBe(4);
  expect(result![0][0]).toBeLessThan(70);
});
