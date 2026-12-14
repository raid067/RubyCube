import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
const live = process.argv.includes("--live");
const base = live
  ? "https://rubycube-studio.web.app/"
  : pathToFileURL("dist/index.html").href;
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto(base + "#/learn?practice=cross");
  await page.getByRole("combobox", { name: "Difficulty" }).selectOption("easy");
  await button("New cross").click();
  await button("Show shortest cross").click();
  const benchmark = await page.getByText(/^\d HTM · /).textContent();
  const [count, solution] = benchmark.split(" HTM · ");
  assert.ok(Number(count) > 0 && Number(count) <= 4);
  for (const move of solution.split(" ")) await button(move).click();
  await page
    .getByText(new RegExp("Cross complete in " + count + " moves"))
    .waitFor();
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await page.goto(base + "#/settings");
  await page
    .getByText("Import 3×3 solves from csTimer", { exact: true })
    .click();
  const file = {
    name: "cstimer.txt",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ session1: [[[0, 15000], "R U", "sample", 1761000000]] }),
    ),
  };
  await page.getByLabel("csTimer export").setInputFiles(file);
  await page.getByText(/1 added · 0 already imported/).waitFor();
  await page.getByLabel("csTimer export").setInputFiles(file);
  await page.getByText(/0 added · 1 already imported/).waitFor();
  await page.goto(base + "#/learn");
  await page.getByRole("link", { name: "Roux", exact: true }).click();
  await page.getByRole("heading", { name: "Roux", exact: true }).waitFor();
  await page.goto(base + "#/?day=2026-12-14&result=12340");
  await page.getByText(/Shared practice result · 12.34/).waitFor();
  if (live) {
    await page.goto(base + "feature-report.html");
    await page.getByRole("heading", { name: "Practice upgrades" }).waitFor();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Cross difficulty, optimal replay, import deduplication, method links, and shared times passed.",
  );
} finally {
  await browser.close();
}
