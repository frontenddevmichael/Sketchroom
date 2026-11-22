#!/usr/bin/env node
// Captures UI evidence: a route at the requested widths, light and dark.
// Usage: node scripts/screenshots.mjs [url] [evidence dir] [widths] [prefix]
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:5173/dev/kit";
const task = process.argv[3] ?? "B0";
const widths = (process.argv[4] ?? "375,1280").split(",").map(Number);
const prefix = process.argv[5] ?? "kit";
const outDir = new URL(`../docs/evidence/${task}/`, import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });

const executablePath = ["/usr/bin/chromium", "/usr/bin/google-chrome"].find(Boolean);
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });

for (const theme of ["light", "dark"]) {
  for (const width of widths) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      deviceScaleFactor: 1,
    });
    await page.goto(`${url}?theme=${theme}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // Reveal-on-scroll sections must be visible before a full-page capture.
    await page.evaluate(async () => {
      const step = window.innerHeight * 0.8;
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 120));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(900);
    const path = `${outDir}${prefix}-${width}-${theme}.png`;
    await page.screenshot({ path, fullPage: true });
    console.log(`wrote ${path}`);
    await page.close();
  }
}

await browser.close();
