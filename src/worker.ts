import { crossCase } from "./cross";
import { solve, randomStateScramble } from "./solver";
self.onmessage = ({ data }) => {
  try {
    if (data?.cross) {
      self.postMessage({ cross: crossCase(data.cross) });
      return;
    }
    self.postMessage({
      moves:
        typeof data === "string" ? solve(data) : randomStateScramble(data?.day),
    });
  } catch (e) {
    self.postMessage({ error: (e as Error).message });
  }
};
