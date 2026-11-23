#!/usr/bin/env node
import { createServer } from "node:http";
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { chromium } from "playwright-core";

const ROOT = new URL("..", import.meta.url).pathname;
const DIST = join(ROOT, "apps/site/dist");
const OUT_DIR = join(ROOT, "docs/evidence/landing");
mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
  ".woff2": "font/woff2",
};

// Start local HTTP server
const server = createServer((req, res) => {
  let url = (req.url || "/").split("?")[0];
  if (url.endsWith("/")) url += "index.html";
  const filePath = join(DIST, url);

  if (existsSync(filePath) && statSync(filePath).isFile()) {
    const ext = extname(filePath);
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404);
    res.end("Not found");
  }
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;
console.log(`Server running at ${baseUrl}`);

const executablePath = ["/usr/lib/chromium/chromium", "/usr/bin/chromium", "/usr/bin/google-chrome"].find(existsSync);
const browser = await chromium.launch({
  executablePath,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

// 1. Full-page captures at 1440 and 390
for (const width of [1440, 390]) {
  for (const theme of ["light", "dark"]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 900 },
      deviceScaleFactor: 1,
    });

    await page.goto(`${baseUrl}/?theme=${theme}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);

    const fullPath = join(OUT_DIR, `scroll-${width}-${theme}.png`);
    await page.screenshot({ path: fullPath, fullPage: true });
    console.log(`Wrote ${fullPath}`);

    await page.close();
  }
}

// 2. Specific section stills
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);

// Hero still (t=0)
const heroEl = await page.$(".sr-hero");
if (heroEl) {
  const p = join(OUT_DIR, "still-hero-t0.png");
  await heroEl.screenshot({ path: p });
  console.log(`Wrote ${p}`);
}

// Bento still
const bentoEl = await page.$(".sr-ink-stage");
if (bentoEl) {
  const p = join(OUT_DIR, "still-bento.png");
  await bentoEl.screenshot({ path: p });
  console.log(`Wrote ${p}`);
}

// Try-it still
const tryEl = await page.$(".sr-try-section");
if (tryEl) {
  const p = join(OUT_DIR, "still-try-it.png");
  await tryEl.screenshot({ path: p });
  console.log(`Wrote ${p}`);
}

// Pricing still
const pricingEl = await page.$(".sr-pricing-section");
if (pricingEl) {
  const p = join(OUT_DIR, "still-pricing.png");
  await pricingEl.screenshot({ path: p });
  console.log(`Wrote ${p}`);
}

// Closing still
const closingEl = await page.$(".sr-closing-section");
if (closingEl) {
  const p = join(OUT_DIR, "still-closing.png");
  await closingEl.screenshot({ path: p });
  console.log(`Wrote ${p}`);
}

// 3. Film steps and Flatten (scroll through film)
const filmEl = await page.$(".sr-film-section");
if (filmEl) {
  // Step 1: Sketch
  await page.evaluate(() => window.scrollTo(0, 800));
  await page.waitForTimeout(400);
  await filmEl.screenshot({ path: join(OUT_DIR, "still-film-001-sketch.png") });

  // Mid flatten
  await page.evaluate(() => window.scrollTo(0, 1400));
  await page.waitForTimeout(400);
  await filmEl.screenshot({ path: join(OUT_DIR, "still-flatten-mid.png") });

  // Step 2: Propose
  await page.evaluate(() => window.scrollTo(0, 2000));
  await page.waitForTimeout(400);
  await filmEl.screenshot({ path: join(OUT_DIR, "still-film-002-propose.png") });

  // Step 3: Commit
  await page.evaluate(() => window.scrollTo(0, 2800));
  await page.waitForTimeout(400);
  await filmEl.screenshot({ path: join(OUT_DIR, "still-film-003-commit.png") });

  // Step 4: Export (t=1)
  await page.evaluate(() => window.scrollTo(0, 3600));
  await page.waitForTimeout(400);
  await filmEl.screenshot({ path: join(OUT_DIR, "still-film-004-export.png") });
  await filmEl.screenshot({ path: join(OUT_DIR, "still-flatten-t1.png") });
  console.log("Wrote film steps and flatten stills");
}

// 4. Accessibility audit with axe-core
const axeSource = readFileSync(join(ROOT, "node_modules/axe-core/axe.min.js"), "utf8");
await page.addScriptTag({ content: axeSource });
const axeResults = await page.evaluate(async () => {
  return await window.axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
  });
});

const seriousOrCritical = axeResults.violations.filter(
  (v) => v.impact === "serious" || v.impact === "critical"
);

console.log(`axe violations: ${axeResults.violations.length} (serious/critical: ${seriousOrCritical.length})`);
for (const v of axeResults.violations) {
  console.log(`  [${v.impact}] ${v.id}: ${v.help}`);
  for (const node of v.nodes.slice(0, 4)) {
    console.log(`    target: ${node.target.join(" ")}`);
  }
}

await page.close();
await browser.close();
server.close();
console.log("Evidence capture complete.");
