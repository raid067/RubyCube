import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const base = process.argv.includes("--live")
    ? "https://rubycube-studio.web.app/"
    : pathToFileURL("dist/index.html").href;
  const button = (name) => p.getByRole("button", { name, exact: true });
  await p.goto(base + "#/learn?practice=top");
  await button("Yellow top drills").waitFor();
  assert.equal(await p.locator(".cases button").count(), 6);
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  if (await button("2D net").count()) await button("2D net").click();
  const center = () =>
    p
      .locator(".fU span")
      .nth(4)
      .evaluate((e) => e.style.backgroundColor);
  assert.equal(await center(), "rgb(255, 218, 65)");
  await button("Yellow top").click();
  assert.equal(await center(), "rgb(243, 247, 255)");
  await button("Yellow top").click();
  await button("Hide hints").click();
  await button("U").click();
  await button("Undo").click();
  await button("Show hints").click();
  for (let i = 0; i < 6; i++) {
    for (let n = 0; n < 16 && !(await button("Next case").count()); n++)
      await p.getByRole("button", { name: /^Play / }).click();
    await button("Next case").click();
  }
  await p.reload();
  await p.getByText("6 / 6 practiced").waitFor();
  await p.goto(base + "#/scan-cube");
  await p.getByText("Show yellow · blue edge up").waitFor();
  await button("orange face").click();
  await p.getByText("Show orange · yellow edge up").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Both orientations, six guided cases, undo, reload and scan directions passed.",
  );
} finally {
  await browser.close();
}
