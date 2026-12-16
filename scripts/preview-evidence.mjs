#!/usr/bin/env node
// Canvas previews + templates evidence: dashboard tiles, room cards (grid), the
// templates modal, axe on the authenticated screens, light and dark.
// Usage: node scripts/preview-evidence.mjs   (BASE env overrides the origin)
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://127.0.0.1:5173";
const OUT = "docs/evidence/canvas-previews";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const problems = [];
page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") problems.push(`console: ${message.text()}`);
});

await page.goto(`${BASE}/signin`, { waitUntil: "networkidle", timeout: 30000 });
await page.getByRole("textbox", { name: "Email" }).fill("owner@sketchroom.test");
await page.getByRole("textbox", { name: "Password" }).fill("sketchroom-dev-1");
await page.getByRole("button", { name: /log in/i }).first().click();
await page.waitForURL((url) => url.pathname === "/", { timeout: 30000 });
await page.waitForTimeout(2200);

const axeSource = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
let blockingTotal = 0;

async function axe(label) {
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () =>
    await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    }),
  );
  const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  blockingTotal += blocking.length;
  console.log(`axe ${label}: ${blocking.length} serious/critical (${results.violations.length} total)`);
  for (const violation of blocking) console.log(`  [${violation.impact}] ${violation.id} — ${violation.help}`);
}

async function viewport(width, height, theme) {
  await page.setViewportSize({ width, height });
  await page.goto(`${BASE}/?theme=${theme}`, { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForTimeout(1800);
  const grid = page.getByRole("button", { name: "Grid view" });
  if ((await grid.getAttribute("aria-pressed")) !== "true") await grid.click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/dashboard-grid-${width}-${theme}.png` });
  await page.getByRole("button", { name: /new room/i }).click();
  await page.getByRole("dialog").waitFor({ state: "visible", timeout: 10000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${OUT}/templates-modal-${width}-${theme}.png` });
  await axe(`dashboard ${width} ${theme} modal`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  await axe(`dashboard ${width} ${theme} grid`);
}

for (const theme of ["light", "dark"]) {
  await viewport(1280, 900, theme);
  await viewport(375, 812, theme);
}

await browser.close();
if (problems.length) {
  console.log("page problems:");
  for (const problem of problems.slice(0, 10)) console.log(`  ${problem}`);
}
if (blockingTotal > 0 || problems.length > 0) process.exit(1);
console.log("\ncanvas preview evidence written to", OUT);
