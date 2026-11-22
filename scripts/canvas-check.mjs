#!/usr/bin/env node
// Loads the canvas spike, reports console errors, request origins and the panel's checks.
import { chromium } from "playwright-core";

const url = process.argv[2] ?? "http://127.0.0.1:5173/spike";

const executablePath = ["/usr/bin/chromium", "/usr/bin/google-chrome"].find(Boolean);
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const messages = [];
const requests = [];
page.on("console", (message) => {
  if (message.type() === "error") messages.push(`console: ${message.text()}`);
});
page.on("pageerror", (error) => messages.push(`pageerror: ${error.message}`));
page.on("requestfailed", (request) => messages.push(`requestfailed: ${request.url()}`));
const statuses = new Map();
page.on("request", (request) => requests.push(request.url()));
page.on("response", (response) => {
  if (response.url().includes("/excalidraw-assets/")) statuses.set(response.url(), response.status());
});

await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(2500);

const origin = new URL(url).origin;
const foreign = requests.filter((request) => !request.startsWith(origin) && !request.startsWith("data:"));
const assets = requests.filter((request) => request.includes("/excalidraw-assets/"));

const report = {
  url,
  assetPath: await page.evaluate(() => window.EXCALIDRAW_ASSET_PATH ?? null),
  canvasElements: await page.locator("canvas").count(),
  thirdPartyRequests: foreign,
  selfHostedAssets: [...statuses].map(([asset, status]) => `${status} ${new URL(asset).pathname}`),
  consoleErrors: messages,
  panel: (await page.locator("aside").innerText()).split("\n").slice(-12),
};

console.log(JSON.stringify(report, null, 2));
await browser.close();
process.exit(messages.length === 0 && foreign.length === 0 ? 0 : 1);
