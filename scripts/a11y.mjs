#!/usr/bin/env node
// Runs axe-core against the running dev server at WCAG 2.2 AA, in both themes.
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:5173/dev/kit";
const axeSource = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const executablePath = ["/usr/bin/chromium", "/usr/bin/google-chrome"].find(Boolean);

const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
let failures = 0;

for (const theme of ["light", "dark"]) {
  for (const viewport of [
    { width: 375, height: 812 },
    { width: 1280, height: 900 },
  ]) {
    const page = await browser.newPage({ viewport });
    const target = `${url}${url.includes("?") ? "&" : "?"}theme=${theme}`;
    await page.goto(target, { waitUntil: "networkidle" });
    await page.addScriptTag({ content: axeSource });
    const results = await page.evaluate(async () =>
      // eslint-disable-next-line no-undef
      await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      }),
    );
    const blocking = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );
    failures += blocking.length;
    const label = `${theme} ${viewport.width}`;
    if (results.violations.length === 0) {
      console.log(`axe ${label}: 0 violations`);
    } else {
      for (const violation of results.violations) {
        console.log(`axe ${label}: [${violation.impact}] ${violation.id} — ${violation.help}`);
        for (const node of violation.nodes.slice(0, 4)) {
          console.log(`    ${node.target.join(" ")}`);
        }
      }
    }
    await page.close();
  }
}

await browser.close();
if (failures > 0) {
  console.error(`\naxe: ${failures} serious/critical violation group(s).`);
  process.exit(1);
}
console.log("\naxe: no serious or critical violations in either theme.");
