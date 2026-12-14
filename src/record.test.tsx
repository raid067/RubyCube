// @vitest-environment jsdom
import { vi, expect, test } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Record } from "./Record";
import { useStudio } from "./store";
test("record timer excludes paused interval and saves once", () => {
  vi.useFakeTimers();
  const view = render(
    <MemoryRouter>
      <Record />
    </MemoryRouter>,
  );
  const click = (t: string) => fireEvent.click(screen.getByText(t));
  click("Start timer only");
  act(() => vi.advanceTimersByTime(1200));
  click("Pause");
  act(() => vi.advanceTimersByTime(800));
  click("Resume");
  act(() => vi.advanceTimersByTime(400));
  click("Stop");
  click("Save time and review");
  expect(useStudio.getState().history[0].ms).toBe(1600);
  view.unmount();
  vi.useRealTimers();
});
