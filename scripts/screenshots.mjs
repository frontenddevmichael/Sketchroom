#!/usr/bin/env node
// Captures B0 evidence: the component kit at 375 and 1280, light and dark.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:5173/dev/kit";
const outDir = new URL("../docs/evidence/B0/", import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });

const executablePath = ["/usr/bin/chromium", "/usr/bin/google-chrome"].find(Boolean);
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });

for (const theme of ["light", "dark"]) {
  for (const width of [375, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      deviceScaleFactor: 1,
    });
    await page.goto(`${url}?theme=${theme}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const path = `${outDir}kit-${width}-${theme}.png`;
    await page.screenshot({ path, fullPage: true });
    console.log(`wrote ${path}`);
    await page.close();
  }
}

await browser.close();
