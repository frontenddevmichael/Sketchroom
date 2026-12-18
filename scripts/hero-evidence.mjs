#!/usr/bin/env node
// Hero evidence: the hero embeds the real product canvas (apps/app/embed.html)
// as the page's only live demo. Captures the hero at 375/768/1280/1920, proves
// the frame is live and interactive, checks axe in the page and inside the
// canvas, and pixel-compares the hero canvas region against the standalone
// embed at the same viewport.
// Usage: node scripts/hero-evidence.mjs [siteUrl] [embedUrl]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const siteUrl = process.argv[2] ?? "http://127.0.0.1:4321/";
const embedUrl = process.argv[3] ?? "http://localhost:5173/app/embed.html";
const outDir = new URL("../docs/evidence/hero-rebuild/", import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
const axeSource = readFileSync(
  new URL("../node_modules/axe-core/axe.min.js", import.meta.url),
  "utf8",
);

const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const errors = [];
const report = [];

const waitCanvas = async (page, timeout = 30000) => {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const frame = page.frames().find((f) => f.url().includes("/app/embed.html"));
    if (frame) {
      try {
        await frame.waitForSelector(".excalidraw", { timeout: 1000 });
        await frame.waitForFunction(
          () => document.body.innerText.includes("checkout-v2"),
          undefined,
          { timeout: 1000 },
        );
        await page.waitForTimeout(1400);
        return frame;
      } catch {
        /* keep waiting */
      }
    }
    await page.waitForTimeout(250);
  }
  throw new Error("canvas frame did not render");
};

const open = async (url, width, height, tag) => {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`${tag}: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${tag} console: ${message.text()}`);
  });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
};

const runAxe = async (target) => {
  await target.addScriptTag({ content: axeSource });
  return target.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
    });
    return result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.length,
      target: v.nodes[0]?.target?.join(" "),
    }));
  });
};

let heroShot = null;
let heroMetrics = null;

for (const width of [375, 768, 1280, 1920]) {
  const { context, page } = await open(siteUrl, width, 900, String(width));
  const frame = await waitCanvas(page);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);

  await page.locator(".hero").screenshot({ path: `${outDir}hero-${width}.png` });

  // Page axe (the whole hero) and canvas axe (inside the same-origin embed).
  await page.addScriptTag({ content: axeSource });
  const pageAxe = await page.evaluate(async () => {
    const result = await window.axe.run(document.querySelector(".hero"), {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
    });
    return result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.length,
      target: v.nodes[0]?.target?.join(" "),
    }));
  });
  const frameAxe = await runAxe(frame);

  const before = await page.evaluate(() => {
    const root = document.querySelector("[data-hero-canvas]");
    const iframe = document.querySelector(".hero__frame");
    const rect = iframe.getBoundingClientRect();
    return {
      active: root?.hasAttribute("data-active") ?? null,
      pointerEvents: getComputedStyle(iframe).pointerEvents,
      iframe: {
        x: rect.x,
        y: rect.y,
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      },
      windowHeight: Math.round(document.querySelector(".hero__window")?.getBoundingClientRect().height ?? 0),
      heroHeight: Math.round(document.querySelector(".hero")?.getBoundingClientRect().height ?? 0),
      overflowX:
        document.documentElement.scrollWidth > document.documentElement.clientWidth,
      frames: document.querySelectorAll("iframe").length,
    };
  });

  // Interaction: click the shield, confirm the canvas takes focus + pointer,
  // then leave the window and confirm it releases.
  await page.locator("[data-hero-activate]").click();
  await page.waitForTimeout(250);
  const active = await page.evaluate(() => ({
    active: document.querySelector("[data-hero-canvas]")?.hasAttribute("data-active"),
    pointerEvents: getComputedStyle(document.querySelector(".hero__frame")).pointerEvents,
  }));
  const focusInFrame = await frame.evaluate(() => {
    const el = document.activeElement;
    return { tag: el?.tagName ?? null, cls: String(el?.className ?? "").slice(0, 40) };
  });
  await page.mouse.move(2, 2);
  await page.waitForTimeout(250);
  const released = await page.evaluate(
    () => !document.querySelector("[data-hero-canvas]")?.hasAttribute("data-active"),
  );

  const row = {
    width,
    heroHeight: before.heroHeight,
    iframeWidth: before.iframe.width,
    iframeHeight: before.iframe.height,
    windowHeight: before.windowHeight,
    frames: before.frames,
    overflowX: before.overflowX,
    interaction: { before: before.pointerEvents, active, focusInFrame, released },
    axe: { page: pageAxe, frame: frameAxe },
  };
  report.push(row);
  console.log(JSON.stringify(row));

  if (width === 1280) {
    heroMetrics = before;
    heroShot = `${outDir}hero-1280-canvas.png`;
    await page.locator(".hero__window").screenshot({ path: heroShot });
  }
  await context.close();
}

// Standalone embed at the exact iframe viewport, compared pixel-for-pixel
// against the hero's visible canvas window.
let diff = null;
if (heroMetrics && heroShot) {
  const w = heroMetrics.iframe.width;
  const h = heroMetrics.iframe.height;
  const { context, page } = await open(embedUrl, w, h, "embed");
  await waitCanvas(page);
  const embedShot = `${outDir}embed-${w}x${h}.png`;
  await page.screenshot({ path: embedShot, clip: { x: 0, y: 0, width: w, height: h } });
  const reader = await context.newPage();
  await reader.goto("about:blank");
  const result = await reader.evaluate(
    async ([a, b]) => {
      const load = async (data) => {
        const blob = await (await fetch(data)).blob();
        return createImageBitmap(blob);
      };
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      // Element screenshots can round a fractional CSS y/height by 1px.
      const width = Math.min(ia.width, ib.width);
      const height = Math.min(ia.height, ib.height);
      const get = (img) => {
        const c = new OffscreenCanvas(img.width, img.height);
        const x = c.getContext("2d");
        x.drawImage(img, 0, 0);
        return x.getImageData(0, 0, img.width, img.height).data;
      };
      const da = get(ia);
      const db = get(ib);
      let best = { dx: 0, dy: 0, differing: Infinity, maxDelta: 0 };
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          let differing = 0;
          let maxDelta = 0;
          for (let y = 2; y < height - 2; y++) {
            for (let x = 2; x < width - 2; x++) {
              const i = (y * width + x) * 4;
              const j = ((y + dy) * width + (x + dx)) * 4;
              const d = Math.max(
                Math.abs(da[i] - db[j]),
                Math.abs(da[i + 1] - db[j + 1]),
                Math.abs(da[i + 2] - db[j + 2]),
              );
              if (d > 0) {
                differing++;
                if (d > maxDelta) maxDelta = d;
              }
            }
          }
          if (differing < best.differing) best = { dx, dy, differing, maxDelta };
        }
      }
      return {
        hero: [ia.width, ia.height],
        embed: [ib.width, ib.height],
        compared: [width, height],
        pixels: (width - 4) * (height - 4),
        alignment: [best.dx, best.dy],
        differing: best.differing,
        maxDelta: best.maxDelta,
      };
    },
    [
      `data:image/png;base64,${readFileSync(heroShot).toString("base64")}`,
      `data:image/png;base64,${readFileSync(embedShot).toString("base64")}`,
    ],
  );
  diff = result;
  await context.close();
}

const summary = { runs: report, pixelDiff: diff, errors };
writeFileSync(`${outDir}report.json`, `${JSON.stringify(summary, null, 2)}\n`);
console.log(JSON.stringify({ pixelDiff: diff }));
console.log(errors.length ? `errors: ${errors.join(" | ")}` : "errors: none");
await browser.close();
