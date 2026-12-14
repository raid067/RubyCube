import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import assert from "node:assert/strict";
const root = resolve("dist");
const server = createServer(async (req, res) => {
  const path = resolve(
    root,
    "." +
      new URL(req.url, "http://127.0.0.1").pathname.replace(
        /\/$/,
        "/index.html",
      ),
  );
  if (!path.startsWith(root + sep)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const type =
      {
        ".html": "text/html",
        ".wasm": "application/wasm",
        ".js": "text/javascript",
      }[extname(path)] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type }).end(await readFile(path));
  } catch {
    res.end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const base = process.argv.includes("--live")
    ? "https://rubycube-studio.web.app"
    : "http://127.0.0.1:" + server.address().port;
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const observed = [];
  page.on("pageerror", (e) => console.log("page error", e.message));
  page.on("requestfailed", (r) =>
    console.log("request failed", r.url().slice(0, 160), r.failure()),
  );
  page.on("response", (r) => {
    if (r.url().includes("vision") || r.url().includes("/models/"))
      console.log(r.status(), r.url());
  });
  page.on("request", (r) => {
    if (r.method() === "POST") observed.push(r.url());
  });
  await page.goto(base + "/#/timer");
  await page.getByLabel("Seconds", { exact: true }).fill("1.8");
  await page.getByRole("button", { name: "Log time" }).click();
  await page.goto(base + "/#/analysis");
  for (const hand of [false, true]) {
    const file = await readFile(
      process.argv[hand ? 3 : 2]?.endsWith(".webm")
        ? process.argv[hand ? 3 : 2]
        : "../work/vision-" + (hand ? "hand" : "empty") + ".webm",
    );
    await page.getByLabel("Solve video", { exact: true }).setInputFiles({
      name: "fixture.webm",
      mimeType: "video/webm",
      buffer: Buffer.from(file),
    });
    await page.getByRole("button", { name: "Analyze with AI" }).click();
    const result = page.getByText(/^Hands visible in /);
    try {
      await result.waitFor({ timeout: 20000 });
    } catch (e) {
      console.log(await page.locator("main").innerText());
      throw e;
    }
    const coverage = Number((await result.textContent()).match(/\d+/)[0]);
    assert.ok(hand ? coverage > 20 : coverage === 0, "Coverage " + coverage);
    if (hand) {
      await page.getByRole("button", { name: "Save video summary" }).click();
      await page.reload();
      await result.waitFor();
    }
  }
  assert.deepEqual(observed, []);
  console.log(
    "Real model distinguished empty footage and visible hands, saved review, and uploaded no video.",
  );
} finally {
  await browser.close();
  server.close();
}
