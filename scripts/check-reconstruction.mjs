import assert from "node:assert/strict";
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
const base = process.argv[2] || pathToFileURL("dist/index.html").href;
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "#/analysis?scramble=R&moves=U+U%27+R%27&ms=1400");
  await page.getByText(/Moves 1–2 return/).waitFor();
  await page
    .getByRole("button", { name: "Compare with two-phase solution" })
    .click();
  await page
    .getByText(/Short reference: 1 HTM/)
    .waitFor({ timeout: 60000 });
  await page.getByRole("button", { name: "PLL · move 3" }).click();
  assert.equal(await page.getByLabel("Replay position").inputValue(), "3");
  await page.goto(base + "#/learn?practice=grips");
  await page.getByRole("button", { name: "Next grip" }).click();
  await page.getByText(/Right index flicks the back-right top edge/).waitFor();
  await page.goto(base + "#/learn?practice=roadmap");
  await page.getByText("Beginner layers").waitFor();
  await page.goto(base + "#/algorithms");
  await page.getByLabel("I know this case").check();
  await page.getByText("My algorithm", { exact: true }).click();
  const field = page.getByLabel("Preferred moves");
  const variant = "D D' " + (await field.inputValue());
  await field.fill(variant);
  await page.getByRole("button", { name: "Save sequence" }).click();
  await page.reload();
  assert.equal(await page.getByLabel("I know this case").isChecked(), true);
  await page.getByText("My algorithm", { exact: true }).click();
  assert.equal(await field.inputValue(), variant);
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("rubycube-v1"));
    data.state.sequence = "R";
    localStorage.setItem("rubycube-v1", JSON.stringify(data));
  });
  await page.goto(base + "#/analysis");
  await page.reload();
  await page.getByText("Record a virtual solve").click();
  await page.getByRole("button", { name: "Start on current scramble" }).click();
  await page.getByRole("button", { name: "R'", exact: true }).click();
  await page.getByText("Reconstruction", { exact: true }).waitFor();
  const share = await page
    .getByRole("link", { name: "Shareable replay link" })
    .getAttribute("href");
  assert.ok(share.includes("times="));
  await page.goto(base + "#/progress");
  await page.getByText(/Earned · First sub-60/).waitFor();
  await page.goto(base+"#/analysis?scramble=R&result=25000&penalty=%2B2");
  await page.getByText("27.00 s · +2").waitFor();
  if(base.startsWith("https://")){
    await page.goto(base+"#/");
    await page.getByText("Daily leaderboard",{exact:true}).click();
    await page.getByRole("button",{name:"Load standings"}).click();
    await page.getByRole("button",{name:"Refresh standings"}).waitFor();
    const report=await page.request.get(base+"feature-report.html");
    assert.ok((await report.text()).includes("Solve reconstruction and training"));
  }
  assert.deepEqual(errors, []);
  console.log(
    "Mobile reconstruction, comparison, recording, replay link, preferences, roadmap, grips and achievements passed.",
  );
} finally {
  await browser.close();
}
