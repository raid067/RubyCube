import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { apply, faces } from "../src/cube.ts";
const launch = () =>
  chromium.launch({
    channel: process.env.CHROME_CHANNEL || undefined,
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--enable-unsafe-swiftshader",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
    ],
  });
let browser = await launch();
try {
  let page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(20000);
  const base = pathToFileURL("dist/index.html").href;
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const click = (name) => btn(name).click();
  const route = async (path, heading) => {
    await page.goto(base + "#/" + path);
    await page
      .locator("header h2")
      .getByText(heading, { exact: true })
      .waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      390,
      path + " overflow",
    );
  };
  await route("scan-cube", "Scan cube");
  await click("Enable camera");
  await page.waitForFunction(
    () => document.querySelector("video")?.videoWidth > 0,
  );
  await click("Capture face");
  await click("Stop camera");
  await click("Reset face");
  const state = apply("R U");
  const palette = ["yellow", "orange", "green", "white", "red", "blue"];
  for (let f = 0; f < 6; f++) {
    await click(palette[f] + " face");
    for (let j = 0; j < 9; j++) {
      await click(palette[faces.indexOf(state[f * 9 + j])]);
      await click("Sticker " + (j + 1) + " ?");
    }
  }
  await click("Confirm cube and validate");
  assert.equal(await page.getByLabel("Cube stickers").inputValue(), state);
  await click("Solve cube");
  await page.getByText("Verified solution").waitFor({ timeout: 60000 });
  await click("Time guided solve");
  const count = await page.getByRole("button", { name: /Go to move/ }).count();
  for (let i = 0; i < count; i++) await click("Next");
  await click("Save guided time");
  await page.getByText(/Replay verified/).waitFor();
  console.log("Manual scan, validation, solver, replay and analysis passed");
  await browser.close();
  browser = await launch();
  page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(45000);
  await route("record", "Record");
  await page.getByLabel("Record camera").check();
  await click("Allow and start recording");
  await page
    .getByText("Stop", { exact: true })
    .waitFor({ timeout: 10000 })
    .catch(async (e) => {
      console.log(await page.locator("main").innerText(), errors);
      throw e;
    });
  await btn("Pause").waitFor();
  await page.getByText(/KB captured/).waitFor();
  await click("Pause");
  await click("Resume");
  await page.getByRole("heading", { name: /^[0-9]+[.][0-9]+ s$/ }).waitFor();
  await click("Stop");
  await page
    .getByText("Export video")
    .waitFor({ timeout: 7000 })
    .catch(async (e) => {
      console.log(await page.locator("main").innerText(), errors);
      throw e;
    });
  await click("Delete clip");
  await click("Save time and review");
  await page.getByText("Manual annotations").waitFor();
  console.log("Simulated camera recording and deletion passed");
  for (const [path, heading] of [
    ["", "Overview"],
    ["timer", "Timer"],
    ["progress", "Progress"],
    ["cube-lab", "Cube lab"],
    ["learn", "Learn"],
    ["algorithms", "Algorithms"],
    ["settings", "Settings"],
  ])
    await route(path, heading);
  assert.deepEqual(errors, []);
  console.log("Mobile navigation passed");
} finally {
  await browser.close();
}
