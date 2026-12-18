#!/usr/bin/env node
/**
 * Landing evidence for the merged hero / responsive rework.
 *
 * Captures the hero element plus viewport shots of every landing section at
 * 375/768/1280/1920, runs axe on the page and inside the live canvas embed,
 * checks 44px tap targets and horizontal overflow across a wider width sweep,
 * verifies menu pause + anchor offset + proposal accept/reset + touch handoff,
 * and checks the reduced-motion static state.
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
const OUT = join(ROOT, "docs", "evidence", "landing-rework");
const BASE = (process.env.SITE_URL ?? "http://127.0.0.1:4321").replace(/\/+$/, "");
const CHROME = process.env.CHROME_PATH ?? "/usr/bin/chromium";
const WIDTHS = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1280, height: 900 },
  { width: 1920, height: 1080 },
];
const SWEEP = [320, 360, 390, 414, 600, 640, 680, 820, 1024, 1440];

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

const report = { runs: [], sweep: [], interactions: {}, touch: {}, reducedMotion: {} };

async function openSite(viewport, options = {}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    ...options,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready).catch(() => {});
  return { context, page, errors };
}

async function waitCanvas(page) {
  const handle = await page.waitForSelector("[data-hero-frame]", { timeout: 30000 });
  const frame = await handle.contentFrame();
  if (!frame) throw new Error("hero iframe missing");
  await frame.waitForSelector(".excalidraw", { timeout: 30000 });
  await frame.waitForFunction(
    () => document.body.innerText.includes("checkout-v2"),
    undefined,
    { timeout: 30000 },
  );
  await page.waitForTimeout(1400);
  return frame;
}

async function axeOn(target) {
  await target.addScriptTag({ path: axePath });
  return target.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.length,
      target: violation.nodes[0]?.target?.join(" "),
    }));
  });
}

function layoutMetrics(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const targets = [];
    for (const el of document.querySelectorAll("a,button,summary,input,select,textarea")) {
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.height < 43.5 || rect.width < 43.5) {
        targets.push(
          `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 24)} ${Math.round(rect.width)}x${Math.round(rect.height)}`,
        );
      }
    }
    const title = document.querySelector(".hero__title");
    const frame = document.querySelector("[data-hero-frame]")?.getBoundingClientRect();
    return {
      overflow: {
        scrollWidth: root.scrollWidth,
        clientWidth: root.clientWidth,
        innerWidth: window.innerWidth,
        horizontal: root.scrollWidth > root.clientWidth,
      },
      targetsUnder44: [...new Set(targets)],
      heroTitleSize: title ? getComputedStyle(title).fontSize : null,
      frame: frame ? { width: Math.round(frame.width), height: Math.round(frame.height) } : null,
      htmlClass: root.className,
    };
  });
}

async function scrollInstant(page, top, wait = 650) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);
  await page.waitForTimeout(wait);
}

for (const { width, height } of WIDTHS) {
  const { context, page, errors } = await openSite({ width, height });
  const frame = await waitCanvas(page);

  const pageAxe = await axeOn(page);
  const frameAxe = await axeOn(frame);
  const metrics = await layoutMetrics(page);

  await page.mouse.move(0, 0);
  await page.locator(".hero").screenshot({ path: join(OUT, `hero-${width}.png`) });

  const statement = await page.evaluate(() => {
    const el = document.querySelector(".statement");
    return {
      top: el.getBoundingClientRect().top + window.scrollY,
      height: el.offsetHeight,
      vh: innerHeight,
    };
  });
  await scrollInstant(
    page,
    Math.round(statement.top + Math.max(0, statement.height - statement.vh) * 0.58),
    750,
  );
  await page.screenshot({ path: join(OUT, `statement-${width}.png`) });

  for (const [selector, name] of [
    [".workflow", "workflow"],
    ["#features", "features"],
    ["#questions", "faq"],
    [".closing", "closing"],
  ]) {
    const top = await page.evaluate(
      (sel) => Math.round(document.querySelector(sel).getBoundingClientRect().top + window.scrollY - 96),
      selector,
    );
    await scrollInstant(page, Math.max(0, top), 800);
    await page.screenshot({ path: join(OUT, `${name}-${width}.png`) });
  }

  await scrollInstant(page, await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 1400);
  await page.screenshot({ path: join(OUT, `footer-${width}.png`) });

  const row = {
    width,
    height,
    axe: { page: pageAxe, frame: frameAxe },
    ...metrics,
    errors,
  };
  report.runs.push(row);
  console.log(
    `run ${width}: axe ${pageAxe.length}/${frameAxe.length}, overflow ${metrics.overflow.horizontal}, <44 ${metrics.targetsUnder44.length}, errors ${errors.length}`,
  );
  await context.close();
}

// Mobile menu overlay, paused Lenis, anchor offset, proposal flow.
{
  const { context, page, errors } = await openSite({ width: 375, height: 812 });
  await waitCanvas(page);
  const before = await page.evaluate(() => {
    const el = document.querySelector("#features");
    return {
      y: Math.round(window.scrollY),
      featuresTop: Math.round(el.getBoundingClientRect().top + window.scrollY),
      bodyHeight: document.body.scrollHeight,
    };
  });
  await page.click(".site-nav__mark");
  await page.waitForTimeout(600);
  const opened = await page.evaluate((baseFeaturesTop) => {
    const dock = document.querySelector("[data-nav-dock]");
    const panel = document.querySelector(".site-nav__open");
    const el = document.querySelector("#features");
    const featuresTop = Math.round(el.getBoundingClientRect().top + window.scrollY);
    return {
      open: dock.dataset.open,
      expanded: document.querySelector(".site-nav__mark").getAttribute("aria-expanded"),
      panelVisibility: getComputedStyle(panel).visibility,
      htmlClass: document.documentElement.className,
      featuresTop,
      bodyHeight: document.body.scrollHeight,
      shifted: Math.abs(featuresTop - baseFeaturesTop) > 1,
    };
  }, before.featuresTop);
  await page.screenshot({ path: join(OUT, "menu-375.png") });
  const menuAxe = await axeOn(page);

  await page.click('.site-nav__item[href="/#features"]');
  await page.waitForTimeout(1800);
  const jumped = await page.evaluate(() => ({
    hash: location.hash,
    open: document.querySelector("[data-nav-dock]").dataset.open ?? null,
    expanded: document.querySelector(".site-nav__mark").getAttribute("aria-expanded"),
    htmlClass: document.documentElement.className,
    targetTop: Math.round(document.querySelector("#features").getBoundingClientRect().top),
    scrollY: Math.round(window.scrollY),
  }));
  await page.screenshot({ path: join(OUT, "menu-anchor-375.png") });

  // Proposal flow, with pointer handoff.
  await page.evaluate(() => {
    const el = document.querySelector("#canvas");
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96, behavior: "instant" });
  });
  await page.waitForTimeout(500);
  await page.click("[data-hero-activate]");
  await page.waitForTimeout(250);
  const active = await page.evaluate(() => ({
    active: document.querySelector("[data-hero-canvas]").dataset.active ?? null,
    pointerEvents: getComputedStyle(document.querySelector(".hero__frame")).pointerEvents,
  }));
  await page.mouse.move(2, 2);
  await page.waitForTimeout(300);
  const released = await page.evaluate(
    () => !document.querySelector("[data-hero-canvas]").hasAttribute("data-active"),
  );
  await page.click("[data-hero-action=accept]");
  await page.waitForTimeout(800);
  const accepted = await page.evaluate(() => ({
    note: document.querySelector("[data-hero-note]").textContent,
    actions: [...document.querySelectorAll("[data-hero-actions] button")].map((b) => b.dataset.heroAction),
  }));
  await page.locator("#canvas").screenshot({ path: join(OUT, "hero-accepted-375.png") });
  await page.click("[data-hero-action=reset]");
  await page.waitForTimeout(800);
  const reset = await page.evaluate(() => ({
    note: document.querySelector("[data-hero-note]").textContent,
    actions: [...document.querySelectorAll("[data-hero-actions] button")].map((b) => b.dataset.heroAction),
  }));
  await page.click("[data-hero-action=dismiss]");
  await page.waitForTimeout(800);
  const dismissed = await page.evaluate(() => ({
    note: document.querySelector("[data-hero-note]").textContent,
    actions: [...document.querySelectorAll("[data-hero-actions] button")].map((b) => b.dataset.heroAction),
  }));

  report.interactions.mobile = {
    before,
    opened,
    menuAxe,
    jumped,
    handoff: { active, released },
    proposal: { accepted, reset, dismissed },
    errors,
  };
  console.log(
    `interactions: open=${opened.open} shifted=${opened.shifted} anchorTop=${jumped.targetTop} accepted=${accepted.actions.join(",")} errors=${errors.length}`,
  );
  await context.close();
}

// Touch emulation: the hint is visible without hover and a tap keeps the
// iframe interactive until the visitor taps outside.
{
  const { context, page, errors } = await openSite(
    { width: 375, height: 812 },
    { hasTouch: true, isMobile: true, deviceScaleFactor: 2 },
  );
  await waitCanvas(page);
  await page.evaluate(() => {
    const el = document.querySelector("#canvas");
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80, behavior: "instant" });
  });
  await page.waitForTimeout(500);
  const hint = await page.evaluate(() => getComputedStyle(document.querySelector(".hero__hint")).opacity);
  await page.tap("[data-hero-activate]");
  await page.waitForTimeout(500);
  const afterTap = await page.evaluate(() => ({
    active: document.querySelector("[data-hero-canvas]").dataset.active ?? null,
    pointerEvents: getComputedStyle(document.querySelector(".hero__frame")).pointerEvents,
  }));
  await page.tap("[data-hero-action=accept]");
  await page.waitForTimeout(700);
  const afterAccept = await page.evaluate(() => ({
    note: document.querySelector("[data-hero-note]").textContent,
    active: document.querySelector("[data-hero-canvas]").dataset.active ?? null,
  }));
  await page.locator("#canvas").screenshot({ path: join(OUT, "hero-touch-accepted-375.png") });
  await page.tap("[data-hero-action=reset]");
  await page.waitForTimeout(500);
  report.touch = { hintOpacity: hint, afterTap, afterAccept, errors };
  console.log(`touch: hint=${hint} activeAfterTap=${afterTap.active} errors=${errors.length}`);
  await context.close();
}

// Reduced motion: no Lenis, no motion classes, static final state.
{
  const { context, page, errors } = await openSite(
    { width: 1280, height: 900 },
    { reducedMotion: "reduce" },
  );
  await waitCanvas(page);
  const state = await page.evaluate(() => {
    const title = document.querySelector(".statement__title");
    const statement = document.querySelector(".statement");
    return {
      htmlClass: document.documentElement.className,
      lenis: document.documentElement.classList.contains("lenis"),
      statementHeight: Math.round(statement.getBoundingClientRect().height),
      titleOpacity: getComputedStyle(title).opacity,
      scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    };
  });
  await page.screenshot({ path: join(OUT, "reduced-motion-1280.png") });
  const reducedAxe = await axeOn(page);
  report.reducedMotion = { ...state, axe: reducedAxe, errors };
  console.log(
    `reduced: lenis=${state.lenis} height=${state.statementHeight} opacity=${state.titleOpacity} axe=${reducedAxe.length}`,
  );
  await context.close();
}

// Width sweep for layout, overflow and tap targets.
for (const width of SWEEP) {
  const { context, page, errors } = await openSite({ width, height: 800 });
  await page.waitForTimeout(800);
  const metrics = await layoutMetrics(page);
  report.sweep.push({
    width,
    overflow: metrics.overflow,
    targetsUnder44: metrics.targetsUnder44,
    heroTitleSize: metrics.heroTitleSize,
    frame: metrics.frame,
    errors,
  });
  console.log(
    `sweep ${width}: overflow ${metrics.overflow.horizontal}, <44 ${metrics.targetsUnder44.length}, title ${metrics.heroTitleSize}`,
  );
  await context.close();
}

await browser.close();

writeFileSync(join(OUT, "report.json"), `${JSON.stringify(report, null, 2)}\n`);

const axeTotal = report.runs.reduce(
  (sum, run) => sum + run.axe.page.length + run.axe.frame.length,
  0,
);
const overflows = [
  ...report.runs.filter((run) => run.overflow.horizontal).map((run) => `${run.width}`),
  ...report.sweep.filter((run) => run.overflow.horizontal).map((run) => `sweep-${run.width}`),
];
const tinyTargets = [
  ...report.runs.flatMap((run) => run.targetsUnder44.map((t) => `${run.width}: ${t}`)),
  ...report.sweep.flatMap((run) => run.targetsUnder44.map((t) => `${run.width}: ${t}`)),
];
const allErrors = [
  ...report.runs.flatMap((run) => run.errors),
  ...report.sweep.flatMap((run) => run.errors),
  ...report.interactions.mobile.errors,
  ...report.touch.errors,
  ...report.reducedMotion.errors,
];

console.log(`Evidence written to ${OUT}`);
console.log(
  `runs ${report.runs.length} · sweep ${report.sweep.length} · axe violations ${axeTotal} · overflow ${overflows.length} · targets <44 ${tinyTargets.length} · errors ${allErrors.length}`,
);
if (axeTotal) {
  for (const run of report.runs) {
    for (const v of [...run.axe.page, ...run.axe.frame]) {
      console.log(`  ${run.width}: ${v.id} (${v.impact}) ${v.target}`);
    }
  }
}
if (overflows.length) console.log(`  Overflow: ${overflows.join(", ")}`);
if (tinyTargets.length) console.log(`  Tiny targets: ${tinyTargets.join(" | ")}`);
if (allErrors.length) console.log(`  Errors: ${[...new Set(allErrors)].join(" | ")}`);
if (axeTotal || overflows.length || tinyTargets.length || allErrors.length) process.exitCode = 1;
