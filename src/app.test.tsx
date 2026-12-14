// @vitest-environment jsdom
import { test, expect, vi } from "vitest";
import { render, fireEvent, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./main";
import {
  apply,
  solved,
  invert,
  simplify,
  parse,
  format,
  isSolved,
  scramble,
  counts,
} from "./cube";
import { average } from "./stats";
import { useStudio } from "./store";
for (const f of "URFDLBMESxyzurfdlb")
  test("turn " + f, () => {
    const unique = Array.from({ length: 54 }, (_, i) =>
      String.fromCharCode(65 + i),
    ).join("");
    expect(new Set(apply(f, unique)).size).toBe(54);
    expect(apply(f, unique)).not.toBe(unique);
    expect(apply(f + " " + f, unique)).toBe(apply(f + "2", unique));
    expect(apply(f + " " + f + "'", unique)).toBe(unique);
    expect(apply(f + "2 " + f + "2", unique)).toBe(unique);
  });
test("orientation and grammar", () => {
  expect(apply("R")).toBe(
    "UUFUUFUUF" +
      "R".repeat(9) +
      "FFDFFDFFD" +
      "DDBDDBDDB" +
      "L".repeat(9) +
      "UBBUBBUBB",
  );
  expect(apply("R M'")).toBe(apply("r"));
  expect(isSolved(apply("x y z"))).toBe(true);
  expect(isSolved(apply("F"))).toBe(false);
  expect(format("Rw  U’")).toBe("r U'");
  expect(() => parse("R3")).toThrow();
  expect(simplify("R U2 U2 R' F F")).toBe("F2");
  expect(counts("x M R2")).toEqual({ moves: 3, htm: 3, qtm: 4 });
  const s = scramble();
  expect(parse(s)).toHaveLength(20);
  expect(apply(invert(s), apply(s))).toBe(solved);
});
test("averages", () => {
  const h = Array.from({ length: 12 }, (_, i) => ({
    at: i,
    ms: i * 1000,
    sequence: "",
    penalty: "OK" as const,
  }));
  expect(average(h, 12)).toBe(5500);
  expect(average([{ ...h[0], penalty: "+2" }, ...h.slice(1)], 5)).toBeCloseTo(
    7000 / 3,
  );
  expect(
    average(
      [{ ...h[0], penalty: "DNF" }, { ...h[1], penalty: "DNF" }, ...h],
      5,
    ),
  ).toBe(Infinity);
});
test("edit, time, save, manual entry", () => {
  vi.useFakeTimers();
  const view = render(
    <MemoryRouter initialEntries={["/cube-lab"]}>
      <App />
    </MemoryRouter>,
  );
  const input = screen.getByLabelText("Moves");
  fireEvent.change(input, { target: { value: "bad" } });
  expect(screen.getByText(/Unknown move/)).toBeTruthy();
  fireEvent.change(input, { target: { value: "R U" } });
  fireEvent.click(screen.getByText("Use in timer"));
  const press = () => fireEvent.keyDown(document.body, { code: "Space" });
  const release = () => fireEvent.keyUp(document.body, { code: "Space" });
  press();
  act(() => vi.advanceTimersByTime(400));
  release();
  act(() => vi.advanceTimersByTime(1000));
  press();
  release();
  expect(useStudio.getState().history[0]).toMatchObject({
    sequence: "R U",
    ms: 1000,
  });
  fireEvent.change(screen.getByLabelText("Seconds"), {
    target: { value: "12.34" },
  });
  fireEvent.click(screen.getByText("Log time"));
  expect(useStudio.getState().history[0].ms).toBe(12340);
  view.unmount();
  vi.useRealTimers();
});
test.each([
  [14650, "+2"],
  [16650, "DNF"],
] as const)("inspection %i", (ms, p) => {
  vi.useFakeTimers();
  useStudio.setState({ history: [], inspection: true });
  const view = render(
    <MemoryRouter initialEntries={["/timer"]}>
      <App />
    </MemoryRouter>,
  );
  const press = () => fireEvent.keyDown(document.body, { code: "Space" });
  const release = () => fireEvent.keyUp(document.body, { code: "Space" });
  press();
  release();
  act(() => vi.advanceTimersByTime(ms));
  press();
  act(() => vi.advanceTimersByTime(350));
  release();
  act(() => vi.advanceTimersByTime(2000));
  press();
  release();
  expect(useStudio.getState().history[0].penalty).toBe(p);
  act(() => useStudio.setState({ history: [] }));
  expect(screen.getByText("0.00")).toBeTruthy();
  view.unmount();
  vi.useRealTimers();
});

test("timer saves CFOP timestamps captured during a solve", () => {
  vi.useFakeTimers();
  const reset = useStudio.getState();
  useStudio.setState({
    history: [],
    inspection: false,
    cfopSplits: true,
    timerFocus: true,
  });
  const view = render(
    <MemoryRouter initialEntries={["/timer"]}>
      <App />
    </MemoryRouter>,
  );
  try {
    fireEvent.keyDown(document.body, { code: "Space" });
    act(() => vi.advanceTimersByTime(400));
    fireEvent.keyUp(document.body, { code: "Space" });
    for (let i = 0; i < 3; i++) {
      act(() => vi.advanceTimersByTime(500));
      fireEvent.keyDown(document.body, { code: "KeyS" });
    }
    act(() => vi.advanceTimersByTime(500));
    fireEvent.keyDown(document.body, { code: "Space" });
    expect(useStudio.getState().history[0]).toMatchObject({
      ms: 2000,
      review: { method: "CFOP", ends: [0.5, 1, 1.5] },
    });
  } finally {
    view.unmount();
    useStudio.setState(reset, true);
    vi.useRealTimers();
  }
});
