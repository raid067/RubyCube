import { chromium } from "playwright";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || undefined,
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const button = (name) => page.getByRole("button", { name, exact: true });
const click = (name) => button(name).click();
const status = (message) =>
  page.getByText(message, { exact: true }).waitFor({ timeout: 20000 });
const home = "https://rubycube-studio.web.app/";
const email = "smoke-" + randomUUID() + "@example.com";
let created = false;
try {
  const response = await page.goto(home + "#/settings");
  assert.equal(response.status(), 200);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel(/Password ·/).fill(randomUUID() + "aA3!");
  await click("Create account");
  await button("Back up now").waitFor();
  created = true;
  await page.goto(home + "#/timer");
  await page.getByLabel("Seconds", { exact: true }).fill("12.34");
  await click("Log time");
  await page.goto(home + "#/settings");
  await click("Back up now");
  await status("Backup saved to Firestore.");
  page.once("dialog", (d) => d.accept());
  await click("Erase local data");
  page.once("dialog", (d) => d.accept());
  await click("Restore");
  await status("Backup restored on this device.");
  await page.goto(home + "#/analysis");
  await page.getByRole("heading", { name: /12\.34/ }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "HTTPS, sign-up, timer backup, local erase, restore and analysis passed",
  );
} finally {
  try {
    if (created) {
      await page.goto(home + "#/settings");
      await page.getByText("Cloud deletion", { exact: true }).click();
      page.once("dialog", (d) => d.accept());
      await click("Delete cloud account");
      await status("Account and cloud backup deleted.");
      console.log("Smoke-test account and data removed");
    }
  } finally {
    await browser.close();
  }
}
