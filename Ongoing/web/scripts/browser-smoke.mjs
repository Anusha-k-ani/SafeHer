#!/usr/bin/env node
import { chromium } from "playwright-core";
import { mkdirSync } from "fs";
import path from "path";

const WEB = process.env.SURAKSHA_WEB_URL || "http://127.0.0.1:3000";
const EXPO = process.env.SURAKSHA_EXPO_URL || "http://127.0.0.1:8081";
const outDir = "/tmp/suraksha-browser-smoke";
mkdirSync(outDir, { recursive: true });
const fails = [];
const ok = (name, cond, detail = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${!cond && detail ? ` — ${detail}` : ""}`);
  if (!cond) fails.push(name);
};
const shot = async (page, name) => page.screenshot({ path: path.join(outDir, `${name}.png`), fullPage: true });

async function webDemoLogin(page, label) {
  await page.goto(`${WEB}/login`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: label }).click();
  await page.waitForURL((url) => !url.pathname.includes("/login"), { timeout: 20000 });
}

async function main() {
  const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--window-size=1280,900"] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);

  await webDemoLogin(page, "Demo: anu");
  await shot(page, "01-web-after-demo-login");
  ok("web citizen login", !page.url().includes("/login"), page.url());
  ok("web home content", /Welcome|Every Street|Report|Suraksha/i.test(await page.locator("body").innerText()));

  await page.goto(`${WEB}/report/incident`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  await shot(page, "02-web-report");
  ok("web report form", /incident|Submit|category|Description/i.test(await page.locator("body").innerText()));
  const desc = page.locator("textarea").first();
  if (await desc.count()) await desc.fill(`[BROWSER SMOKE] ${new Date().toISOString()}`);
  const submit = page.getByRole("button", { name: /submit/i }).first();
  if (await submit.count()) {
    await submit.click();
    await page.waitForTimeout(2000);
    await shot(page, "03-web-report-submit");
  }

  await page.goto(`${WEB}/my-reports`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  await shot(page, "04-web-my-reports");
  ok("web my-reports", /My reports|INC-|No reports|submitted|verified/i.test(await page.locator("body").innerText()));

  await page.goto(`${WEB}/login`, { waitUntil: "networkidle" });
  // switch to authority mode then demo reviewer
  await page.getByRole("button", { name: "Authority Login" }).click();
  await page.getByRole("button", { name: "Demo: reviewer" }).click();
  await page.waitForURL((url) => url.pathname.startsWith("/authority") || !url.pathname.includes("/login"), { timeout: 20000 });
  await shot(page, "05-web-authority");
  ok("authority login", page.url().includes("/authority") || /Overview|Incident/i.test(await page.locator("body").innerText()), page.url());

  await page.goto(`${WEB}/authority/incidents`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  await shot(page, "06-web-incidents");
  ok("authority incidents", /Incident Management|submitted|under_review|verified|flagged/i.test(await page.locator("body").innerText()));

  await page.goto(`${WEB}/authority/map`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  await shot(page, "07-web-map");
  const mapText = await page.locator("body").innerText();
  ok("authority map", /Hotspot|map|district|incident|risk|Intelligence/i.test(mapText) || (await page.locator(".leaflet-container").count()) > 0, mapText.slice(0, 120));

  const mobile = await context.newPage();
  await mobile.goto(EXPO, { waitUntil: "domcontentloaded" });
  await mobile.waitForTimeout(4000);
  await shot(mobile, "08-expo-home");
  ok("expo home", /Suraksha|Demo|Sign in|Every Street/i.test(await mobile.locator("body").innerText()));
  const demo = mobile.getByText(/Demo:\s*anu/i).first();
  ok("expo has demo button", (await demo.count()) > 0);
  if (await demo.count()) {
    await demo.click();
    await mobile.waitForTimeout(4000);
    await shot(mobile, "09-expo-after-login");
    ok("expo logged in", /Welcome|Report|Street|Home|incident/i.test(await mobile.locator("body").innerText()));
  }

  await browser.close();
  console.log(`\nScreenshots: ${outDir}`);
  if (fails.length) {
    console.error(`Browser smoke FAILED: ${fails.join(", ")}`);
    process.exit(1);
  }
  console.log("\nBrowser smoke OK");
}

main().catch((e) => { console.error(e); process.exit(1); });
