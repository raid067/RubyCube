import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const live = process.argv.includes("--live");
  const base = live
    ? "https://rubycube-studio.web.app/"
    : pathToFileURL("dist/index.html").href;
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base + "#/cube-lab?scramble=R");
  const moves = page.getByLabel("Moves", { exact: true });
  assert.equal(await moves.inputValue(), "R");
  const controls = page.getByLabel("Cube controls", { exact: true });
  await controls.focus();
  await page.keyboard.press("Shift+U");
  assert.equal(await moves.inputValue(), "R U'");
  await page.getByRole("button", { name: "Random-state scramble" }).click();
  await page.waitForFunction(
    () => document.querySelector("textarea")?.value.split(" ").length > 3,
  );
  const sequence = await moves.inputValue();
  assert.match(sequence, /^[URFDLB]['2]?( [URFDLB]['2]?)*$/);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  await page.getByRole("link", { name: "Open solve link" }).click();
  assert.match(
    await page.getByLabel("Cube stickers").inputValue(),
    /^[URFDLB]{54}$/,
  );
  await page.goto(base + "#/");
  await page.getByRole("button", { name: "Reveal scramble" }).click();
  const challenge = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Daily challenge" }) });
  const notation = challenge.locator(".notation");
  await notation.waitFor();
  const first = await notation.textContent();
  await page.reload();
  await page.getByRole("button", { name: "Reveal scramble" }).click();
  assert.equal(await notation.textContent(), first);
  if (live) {
    await page.goto(base + "feature-report.html");
    await page
      .getByRole("heading", { name: "RubyCube feature report" })
      .waitFor();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Keyboard turns, random-state scramble, share link, daily replay and mobile layout passed.",
  );
} finally {
  await browser.close();
}
