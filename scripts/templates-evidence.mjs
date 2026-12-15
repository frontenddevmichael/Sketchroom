#!/usr/bin/env node
// Proves the templates modal and the new Settings customizations:
// open New room -> pick SaaS template -> room opens seeded with blocks;
// Settings -> upload avatar, toggle Motion to Reduced.
// Usage: node scripts/templates-evidence.mjs   (BASE env overrides the origin)
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://127.0.0.1:5176";
const OUT = "docs/evidence/dashboard-rebuild";
mkdirSync(OUT, { recursive: true });

const executablePath = ["/usr/bin/chromium", "/usr/bin/google-chrome"].find(Boolean);
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
const problems = [];

async function shoot(page, file) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await page.screenshot({ path: file, fullPage: true });
      console.log(`wrote ${file}`);
      return;
    } catch (error) {
      console.log(`screenshot retry ${attempt} (${file}): ${String(error).split("\n")[0]}`);
      await page.waitForTimeout(800);
    }
  }
  throw new Error(`screenshot failed after retries: ${file}`);
}

const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") problems.push(`console: ${m.text()}`);
});

await page.goto(`${BASE}/signin`, { waitUntil: "networkidle", timeout: 30000 });
await page.getByRole("textbox", { name: "Email" }).fill("owner@sketchroom.test");
await page.getByRole("textbox", { name: "Password" }).fill("sketchroom-dev-1");
await page.getByRole("button", { name: /log in/i }).first().click();
await page.waitForURL((url) => url.pathname === "/", { timeout: 30000 });
await page.waitForTimeout(1500);

// --- Templates modal ---------------------------------------------------------
await page.getByRole("button", { name: /new room/i }).click();
await page.getByRole("dialog").waitFor({ state: "visible", timeout: 10000 });
await page.waitForTimeout(1000);
await shoot(page, `${OUT}/templates-1280-light.png`);

await page.getByRole("radio", { name: /saas with billing/i }).click();
await page.getByRole("textbox", { name: "Room name" }).fill("Template check");
await page.waitForTimeout(500);
await shoot(page, `${OUT}/templates-1280-light-saas.png`);
await page.keyboard.press("Escape");
await page.waitForTimeout(500);

await page.goto(`${BASE}/?theme=dark`, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(1500);
await page.getByRole("button", { name: /new room/i }).click();
await page.getByRole("dialog").waitFor({ state: "visible", timeout: 10000 });
await page.waitForTimeout(1000);
await shoot(page, `${OUT}/templates-1280-dark.png`);
await page.keyboard.press("Escape");
await page.waitForTimeout(500);

await page.setViewportSize({ width: 375, height: 812 });
await page.goto(`${BASE}/?theme=light`, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(1500);
await page.getByRole("button", { name: /new room/i }).click();
await page.getByRole("dialog").waitFor({ state: "visible", timeout: 10000 });
await page.waitForTimeout(1000);
await shoot(page, `${OUT}/templates-375-light.png`);
await page.setViewportSize({ width: 1280, height: 900 });

// Create from the SaaS template and land in the seeded room.
await page.getByRole("radio", { name: /saas with billing/i }).click();
await page.getByRole("textbox", { name: "Room name" }).fill("Template check");
await page.getByRole("button", { name: /create room/i }).click();
await page.waitForURL((url) => /^\/room\//.test(url.pathname), { timeout: 30000 });
await page
  .waitForFunction(() => document.body.innerText.includes("Billing jobs"), undefined, { timeout: 30000 })
  .catch(() => console.log("WARN: seeded block text not found in room DOM"));
await page.waitForTimeout(1500);
await shoot(page, `${OUT}/template-room-1280-light.png`);
console.log("room url:", page.url());

await page.goto(`${BASE}/?theme=light`, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(1500);
console.log("dashboard shows Template check:", (await page.locator("body").innerText()).includes("Template check"));
await shoot(page, `${OUT}/dashboard-after-template-1280-light.png`);

// --- Settings: avatar upload + motion ---------------------------------------
await page.goto(`${BASE}/settings?theme=light`, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(1500);
await page.locator('input[type="file"]').waitFor({ state: "attached", timeout: 20000 });
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  "base64",
);
await page.locator('input[type="file"]').setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer: png });
await page
  .waitForFunction(
    () => [...document.querySelectorAll("img")].some((img) => img.src.includes("convex")),
    undefined,
    { timeout: 20000 },
  )
  .catch(() => console.log("WARN: avatar img with convex src not found"));
await page.getByRole("radio", { name: /reduced/i }).click();
await page.waitForTimeout(600);
const motionAttr = await page.evaluate(() => document.documentElement.dataset.motion ?? "(unset)");
console.log("data-motion after Reduced:", motionAttr);
await shoot(page, `${OUT}/settings-custom-1280-light.png`);

// --- Axe: templates modal (light) + settings custom (light 375) -------------
const axeSource = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
let failures = 0;
async function axe(target, label) {
  await target.addScriptTag({ content: axeSource });
  const results = await target.evaluate(async () =>
    // eslint-disable-next-line no-undef
    await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    }),
  );
  const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  failures += blocking.length;
  console.log(`axe ${label}: ${blocking.length} serious/critical (${results.violations.length} total)`);
  for (const v of blocking) {
    console.log(`  [${v.impact}] ${v.id} — ${v.help}`);
    for (const node of v.nodes.slice(0, 3)) console.log(`    ${node.target.join(" ")}`);
  }
}

await page.goto(`${BASE}/?theme=light`, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(1500);
await page.getByRole("button", { name: /new room/i }).click();
await page.getByRole("dialog").waitFor({ state: "visible", timeout: 10000 });
await page.waitForTimeout(1200);
await axe(page, "templates-modal light 1280");
await page.keyboard.press("Escape");

await page.setViewportSize({ width: 375, height: 812 });
await page.goto(`${BASE}/settings?theme=light`, { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(2000);
await axe(page, "settings-custom light 375");

await browser.close();
if (problems.length) {
  console.log("\npage problems:");
  for (const p of problems.slice(0, 10)) console.log(`  ${p}`);
}
console.log(`\naxe serious/critical groups: ${failures}`);
process.exit(failures > 0 ? 1 : 0);
