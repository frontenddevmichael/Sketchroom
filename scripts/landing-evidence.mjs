#!/usr/bin/env node
/**
 * Landing-page evidence: full-page screenshots at every breakpoint and theme,
 * focused interaction shots, and an axe run for each. Requires the site to be
 * running (pnpm --filter @sketchroom/site dev) and Chromium on the machine.
 *
 *   node scripts/landing-evidence.mjs
 *
 * Env: SITE_URL (default http://127.0.0.1:4321), CHROME_PATH.
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const require = createRequire(import.meta.url);
const axePath = require.resolve("axe-core/axe.min.js");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs", "evidence", "landing-2026-12");
const BASE = process.env.SITE_URL ?? "http://127.0.0.1:4321";
const CHROME = process.env.CHROME_PATH ?? "/usr/bin/chromium";
const WIDTHS = [375, 768, 1280, 1920];
const THEMES = ["light", "dark"];

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

const report = [];

async function settle(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 35));
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(700);
}

async function audit(page, label) {
  await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(async () => {
    const result = await axe.run(document, { resultTypes: ["violations"] });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.map((node) => node.target.join(" ")),
    }));
  });
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  const lenis = await page.evaluate(() => ({
    active: document.documentElement.classList.contains("lenis"),
    stopped: document.documentElement.classList.contains("lenis-stopped"),
  }));
  report.push({
    label,
    violations,
    overflow,
    horizontalOverflow: overflow.scrollWidth > overflow.innerWidth,
    lenis,
  });
}

for (const width of WIDTHS) {
  for (const theme of THEMES) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.goto(`${BASE}/?theme=${theme}`, { waitUntil: "networkidle" });
    await settle(page);
    await page.screenshot({ path: join(OUT, `full-${width}-${theme}.png`), fullPage: true });
    await audit(page, `full ${width} ${theme}`);
    report[report.length - 1].consoleErrors = errors;
    await page.close();
  }
}

// Focused states, desktop.
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(`${BASE}/?theme=light`, { waitUntil: "networkidle" });

  await page.locator("#product").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.locator("[data-demo]").screenshot({ path: join(OUT, "demo-proposed.png") });
  await page.locator("[data-demo-accept]").click();
  await page.waitForTimeout(350);
  await page.locator("[data-demo]").screenshot({ path: join(OUT, "demo-committed.png") });

  const band = await page.evaluate(() => {
    const section = document.querySelector("[data-state-band]");
    return { top: section.offsetTop, height: section.offsetHeight, viewport: innerHeight };
  });
  await page.evaluate((box) => scrollTo(0, box.top + (box.height - box.viewport) * 0.55), band);
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(OUT, "state-committed.png") });

  await page.locator(".closing").scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await page.locator(".closing").screenshot({ path: join(OUT, "closing-committed.png") });
  await page.close();
}

// Mobile menu, then its audit.
{
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto(`${BASE}/?theme=light`, { waitUntil: "networkidle" });
  await page.locator("[data-menu-open]").click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: join(OUT, "menu-open-375.png") });
  await audit(page, "menu open 375 light");
  await page.close();
}

// Reduced motion: the band should be static and fully committed.
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  await page.goto(`${BASE}/?theme=light`, { waitUntil: "networkidle" });
  await page.locator("[data-state-band]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await page.locator("[data-state-band]").screenshot({ path: join(OUT, "reduced-motion-1280.png") });
  await audit(page, "reduced motion 1280 light");
  await page.close();
}

await browser.close();

writeFileSync(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);

const violations = report.reduce((total, run) => total + run.violations.length, 0);
const overflow = report.filter((run) => run.horizontalOverflow).map((run) => run.label);
const errors = report.flatMap((run) => run.consoleErrors ?? []);

console.log(`Evidence written to ${OUT}`);
console.log(`Runs: ${report.length} · axe violations: ${violations} · horizontal overflow: ${overflow.length} · console errors: ${errors.length}`);
for (const run of report) {
  for (const violation of run.violations) {
    console.log(`  ${run.label}: ${violation.id} (${violation.impact}) ${violation.nodes.join(", ")}`);
  }
}
if (overflow.length) console.log(`  Overflow: ${overflow.join(", ")}`);
if (errors.length) console.log(`  Errors: ${[...new Set(errors)].join(" | ")}`);
