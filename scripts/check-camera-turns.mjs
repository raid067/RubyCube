import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const base = process.argv[2] || pathToFileURL("dist/index.html").href;
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "#/analysis");
  await page.getByText("Import a recorded solve", { exact: true }).click();
  await page
    .getByLabel("Recording file")
    .setInputFiles(process.argv[3] || "scripts/fixtures/turn-sequence.webm");
  await page.getByLabel("Recorded scramble").fill("R U F2 L D B");
  await page.getByLabel("Solve duration (seconds)").fill("3.3");
  await page.getByRole("button", { name: "Open recorded solve" }).click();
  await page
    .getByText("Reconstruct turns from video · beta", { exact: true })
    .click();
  await page.waitForFunction(
    () => document.querySelector("video")?.readyState >= 2,
  );
  await page
    .getByRole("button", { name: "Use current frame as start" })
    .click();
  const canvas = page.getByLabel("Mark corners on the starting frame"),
    box = await canvas.boundingBox();
  for (const [x, y] of [
    [160, 16],
    [288, 74],
    [158, 132],
    [30, 74],
    [158, 265],
    [30, 207],
    [288, 207],
  ]) {
    await canvas.click({
      position: { x: (x / 360) * box.width, y: (y / 300) * box.height },
    });
  }
  await page.getByRole("button", { name: "Track face turns" }).click();
  try {
    await page
      .getByText(/6 proposed moves · Sequence reaches solved/)
      .waitFor({ timeout: 20000 });
  } catch (e) {
    console.log(await page.locator("main").innerText());
    throw e;
  }
  await page
    .getByRole("button", { name: "Use these moves in annotations" })
    .click();
  assert.equal(
    await page.getByLabel("Executed moves").inputValue(),
    "B' D' L' F2 U' R'",
  );
  await page.getByRole("button", { name: "Save annotations" }).click();
  await page.getByText(/Replay verified/).waitFor();
  await page.reload();
  await page.getByText(/Replay verified/).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Imported a synthetic camera clip, recovered 6/6 known moves and reopened verified replay.",
  );
} finally {
  await browser.close();
}
