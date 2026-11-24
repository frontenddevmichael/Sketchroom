// Proves /room/:id persists through Convex: create a room, add a typed block,
// watch the save tag, reload, and check a second tab receives the live write.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://127.0.0.1:5173";
const OUT = "docs/evidence/room-sync";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
const problems = [];
for (const tab of [page]) {
  tab.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  tab.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
}

await page.goto(`${BASE}/signin`, { waitUntil: "networkidle" });
await page.getByLabel("Email").fill("owner@sketchroom.test");
await page.getByLabel("Password").fill("sketchroom-dev-1");
await page.getByRole("button", { name: /sign in with email/i }).click();
await page.waitForURL((url) => url.pathname === "/", { timeout: 20000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/dashboard-1280-light.png` });

await page.getByRole("button", { name: "New room" }).click();
await page.getByLabel("Room name").fill("Sync check");
await page.getByRole("button", { name: "Create room" }).click();
await page.waitForURL((url) => /^\/room\/[a-z0-9]{32}$/.test(url.pathname), { timeout: 20000 });
const roomUrl = page.url();
await page.waitForTimeout(1500);

const addBlock = async (type) => {
  await page.getByRole("button", { name: "Add block (B)" }).click();
  await page.getByRole("button", { name: type, exact: true }).click();
  await page.waitForSelector('[data-status="saving"]', { timeout: 8000 });
  await page.waitForSelector('[data-status="saved"]', { timeout: 15000 });
  await page.waitForTimeout(400);
};

await addBlock("Service");
await page.screenshot({ path: `${OUT}/room-block-1280-light.png` });

// A second tab on the same room, before the next write, receives it live.
const live = await context.newPage();
live.on("pageerror", (error) => problems.push(`live pageerror: ${error.message}`));
await live.goto(roomUrl, { waitUntil: "networkidle" });
await live.getByText("Service 1", { exact: true }).waitFor({ timeout: 20000 });

await addBlock("Database");
const liveGotIt = await live
  .getByText("Database 2", { exact: true })
  .waitFor({ timeout: 20000 })
  .then(() => true)
  .catch(() => false);

// Presence: the pointer moves, then the row is read straight from the backend.
await page.mouse.move(520, 360);
await page.mouse.move(560, 400);
await page.waitForTimeout(3200);
let presenceRows = "unread";
try {
  presenceRows = execFileSync("npx", ["convex", "data", "roomPresence"], {
    encoding: "utf8",
    timeout: 60000,
  }).trim();
} catch (error) {
  presenceRows = `read failed: ${error instanceof Error ? error.message : String(error)}`;
}

// Reload: the scene must come back from elements.load, not from memory.
await page.reload({ waitUntil: "networkidle" });
await page.getByText("Service 1", { exact: true }).waitFor({ timeout: 20000 });
const duplicates = await page.getByText("Service 1", { exact: true }).count();
const blocks = await page.getByText(/^(Service 1|Database 2)$/).count();

for (const width of [375, 768, 1280, 1920]) {
  for (const scheme of ["light", "dark"]) {
    await page.setViewportSize({ width, height: width < 1280 ? 860 : 1000 });
    await page.emulateMedia({ colorScheme: scheme });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/room-${width}-${scheme}.png` });
  }
}
for (const width of [375, 1280]) {
  for (const scheme of ["light", "dark"]) {
    await live.setViewportSize({ width, height: width < 1280 ? 860 : 1000 });
    await live.emulateMedia({ colorScheme: scheme });
    await live.bringToFront();
    await live.waitForTimeout(300);
  }
}
await page.bringToFront();
await page.setViewportSize({ width: 1280, height: 800 });
await page.emulateMedia({ colorScheme: "light" });
await page.waitForTimeout(300);

console.log(JSON.stringify({ roomUrl, blocks, duplicates, liveGotIt, presenceRows }, null, 2));
console.log(problems.length === 0 ? "no console errors" : problems.join("\n"));
await browser.close();
