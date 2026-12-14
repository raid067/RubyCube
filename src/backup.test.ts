import { expect, test } from "vitest";
import { readBackup, backupJSON } from "./backup";
const state = {
  sequence: "U R",
  history: [{ at: 1, ms: 123, penalty: "OK", sequence: "R" }],
  inspection: false,
  blue: true,
};
test("backup round trip and media exclusion", () => {
  const data = readBackup(backupJSON({ ...state, video: "secret" }));
  expect(data.history).toEqual(state.history);
  expect(data).not.toHaveProperty("video");
});
test("reject corrupt or oversized backups before restoration", () => {
  for (const bad of [
    { sequence: "?" },
    { scan: "U" },
    { history: [{ ms: -3 }] },
    { session: "x".repeat(200001) },
  ])
    expect(() => backupJSON({ ...state, ...bad })).toThrow();
});
