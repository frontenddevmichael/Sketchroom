#!/usr/bin/env node
// Evidence for the dashboard-family rebuild: signed-in captures of Rooms,
// Shared, Archive, Credits and Settings at 375/768/1280/1920 in both themes,
// a reduced-motion frame, and axe (WCAG 2.2 AA) serious/critical gates.
// Usage: node scripts/dashboard-evidence.mjs   (BASE env overrides the origin)
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://127.0.0.1:5176";
const OUT = "docs/evidence/dashboard-rebuild";
mkdirSync(OUT, { recursive: true });

const ROUTES = [
  ["dashboard", "/"],
  ["shared", "/#shared"],
  ["archive", "/#archive"],
  ["credits", "/credits"],
  ["settings", "/settings"],
];

/** Hash sections live on `/`; theme must stay in the query, before the hash. */
const urlFor = (path, theme) =>
  path.startsWith("/#") ? `${BASE}/?theme=${theme}${path}` : `${BASE}${path}?theme=${theme}`;
const WIDTHS = [375, 768, 1280, 1920];
const THEMES = ["light", "dark"];

const executablePath = ["/usr/bin/chromium", "/usr/bin/google-chrome"].find(Boolean);
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
const problems = [];

// One signed-in context, shared across captures (session persists).
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") problems.push(`console: ${message.text()}`);
});

async function shoot(target, file) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await target.screenshot({ path: file, fullPage: true });
      return;
    } catch (error) {
      console.log(`screenshot retry ${attempt} (${file}): ${String(error).split("\n")[0]}`);
      await target.waitForTimeout(800);
    }
  }
  throw new Error(`screenshot failed after retries: ${file}`);
}

/** Full-page capture with a fresh-page viewport fallback (one frame crashes
 *  full-page capture in headless Chromium; the fallback still proves layout). */
async function capture(url, width, file) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1200);
      await shoot(page, file);
      return;
    } catch (error) {
      console.log(`capture retry ${attempt} (${file}): ${String(error).split("\n")[0]}`);
      await page.waitForTimeout(800).catch(() => {});
    }
  }
  const fallback = await context.newPage();
  try {
    await fallback.setViewportSize({ width, height: 900 });
    await fallback.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    await fallback.evaluate(() => document.fonts.ready);
    await fallback.waitForTimeout(1200);
    await fallback.screenshot({ path: file });
    console.log(`viewport fallback wrote ${file}`);
  } finally {
    await fallback.close();
  }
}

await page.goto(`${BASE}/signin`, { waitUntil: "networkidle", timeout: 30000 });
await page.getByRole("textbox", { name: "Email" }).fill("owner@sketchroom.test");
await page.getByRole("textbox", { name: "Password" }).fill("sketchroom-dev-1");
await page
  .getByRole("button", { name: /log in|sign in/i })
  .first()
  .click();
await page.waitForURL((url) => url.pathname === "/", { timeout: 30000 });
await page.waitForTimeout(1500);
console.log("signed in; dashboard heading:", await page.locator("h1").first().innerText());

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    for (const [name, path] of ROUTES) {
      const url = urlFor(path, theme);
      const file = `${OUT}/${name}-${width}-${theme}.png`;
      await capture(url, width, file); // entrance (sr-rise, 700ms) settled inside
      console.log(`wrote ${file}`);
    }
  }
}

// Reduced motion: final states only, no blur-fade travel.
{
  const rm = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
    storageState: await context.storageState(),
  });
  const rmPage = await rm.newPage();
  await rmPage.goto(`${BASE}/?theme=light`, { waitUntil: "networkidle", timeout: 30000 });
  await rmPage.waitForTimeout(600);
  await shoot(rmPage, `${OUT}/dashboard-1280-reduced-motion.png`);
  console.log(`wrote ${OUT}/dashboard-1280-reduced-motion.png`);
  await rm.close();
}

// Axe: serious/critical only, per route at 375 + 1280 in both themes.
// Runs in a fresh context: 41 full-page captures exhaust the first one
// (ERR_INSUFFICIENT_RESOURCES on later navigations).
const axeSource = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
let axeFailures = 0;
const axeCtx = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  storageState: await context.storageState(),
});
let axePage = await axeCtx.newPage();
async function axeGoto(url, width) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await axePage.setViewportSize({ width, height: 900 });
      await axePage.goto(url, { waitUntil: "networkidle", timeout: 30000 });
      // Let queries settle: a still-disabled Export button (opacity .4)
      // otherwise reads as a contrast failure mid-load. Also wait out the
      // sr-rise entrance (up to ~1.1s of staggered blur-fade).
      await axePage.waitForTimeout(1500);
      await axePage
        .waitForFunction(
          () => [...document.querySelectorAll(".sr-rise")].every((el) => getComputedStyle(el).opacity === "1"),
          { timeout: 8000 },
        )
        .catch(() => {});
      // Rows mount after queries resolve and animate in afterwards; wait
      // for a populated, settled set before running axe.
      await axePage
        .waitForFunction(
          () => {
            const els = [...document.querySelectorAll(".sr-rise")];
            return els.length > 8 && els.every((el) => getComputedStyle(el).opacity === "1");
          },
          { timeout: 15000 },
        )
        .catch(() => {});
      // Export buttons enable once exportData resolves; axe reads their
      // disabled state (40% opacity) as a contrast failure mid-load.
      await axePage
        .waitForFunction(
          () => {
            const btn = [...document.querySelectorAll("button")].find(
              (b) => b.textContent.trim() === "Export",
            );
            return !btn || !btn.disabled;
          },
          { timeout: 10000 },
        )
        .catch(() => {});
      return;
    } catch (error) {
      console.log(`axe goto retry ${attempt} (${url}): ${String(error).split("\n")[0]}`);
      await axePage.close().catch(() => {});
      axePage = await axeCtx.newPage();
    }
  }
  throw new Error(`axe goto failed: ${url}`);
}
for (const theme of THEMES) {
  for (const width of [375, 1280]) {
    for (const [name, path] of ROUTES) {
      const target = urlFor(path, theme);
      await axeGoto(target, width);
      const page = axePage;
      await page.addScriptTag({ content: axeSource });
      const results = await page.evaluate(async () =>
        // eslint-disable-next-line no-undef
        await window.axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
        }),
      );
      const blocking = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      axeFailures += blocking.length;
      console.log(
        `axe ${name} ${theme} ${width}: ${blocking.length} serious/critical (${results.violations.length} total)`,
      );
      for (const violation of blocking) {
        console.log(`  [${violation.impact}] ${violation.id} — ${violation.help}`);
        for (const node of violation.nodes.slice(0, 3)) console.log(`    ${node.target.join(" ")}`);
      }
    }
  }
}

await axeCtx.close();
await context.close();
await browser.close();

if (problems.length) {
  console.log("\npage problems:");
  for (const problem of problems.slice(0, 20)) console.log(`  ${problem}`);
}
console.log(`\naxe serious/critical groups: ${axeFailures}`);
process.exit(axeFailures > 0 ? 1 : 0);
