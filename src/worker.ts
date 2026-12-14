import { solve, randomStateScramble } from "./solver";
self.onmessage = ({ data }) => {
  try {
    self.postMessage({
      moves:
        typeof data === "string" ? solve(data) : randomStateScramble(data?.day),
    });
  } catch (e) {
    self.postMessage({ error: (e as Error).message });
  }
};
