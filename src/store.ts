import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { scramble } from "./cube";
import type { Solve } from "./stats";
type State = {
  known?: string[];
  preferred?: Record<string, string>;
  yellowTop: boolean;
  drills?: number[];
  session?: string;
  cfopSplits?: boolean;
  timerFocus?: boolean;
  background?: string;
  sticker?: "rounded" | "square";
  contrast?: boolean;
  done?: number[];
  attempts?: import("./training").Attempt[];
  custom?: import("./training").Algorithm[];
  scan?: string;
  sequence: string;
  history: Solve[];
  blue: boolean;
  inspection: boolean;
};
export const useStudio = create<State>()(
  persist(
    () => ({
      sequence: scramble(),
      yellowTop: true as boolean,
      history: [] as Solve[],
      blue: false as boolean,
      inspection: false as boolean,
    }),
    {
      name: "rubycube-v1",
      storage: createJSONStorage(() => ({
        getItem(k) {
          try {
            return localStorage.getItem(k);
          } catch {
            return null;
          }
        },
        setItem(k, v) {
          try {
            localStorage.setItem(k, v);
          } catch {
            document.getElementById("warning")!.textContent =
              "Device storage unavailable. Changes may be lost on reload.";
          }
        },
        removeItem(k) {
          localStorage.removeItem(k);
        },
      })),
    },
  ),
);
export const update = useStudio.setState;
