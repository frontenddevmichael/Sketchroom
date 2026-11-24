import { chromium } from "playwright-core";

const BASE = "http://127.0.0.1:5173";
const OUT = "docs/evidence/canvas-properties";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium" });

const signin = await browser.newPage();
for (const width of [375, 768, 1280, 1920]) {
  for (const scheme of ["light", "dark"]) {
    await signin.setViewportSize({ width, height: width < 768 ? 780 : 900 });
    await signin.emulateMedia({ colorScheme: scheme });
    await signin.goto(`${BASE}/signin`, { waitUntil: "networkidle" });
    await signin.waitForTimeout(900);
    await signin.screenshot({ path: `${OUT}/auth-${width}-${scheme}.png` });
  }
}

// Password focus: the companion closes its eyes.
await signin.setViewportSize({ width: 1280, height: 800 });
await signin.emulateMedia({ colorScheme: "light" });
await signin.goto(`${BASE}/signin`, { waitUntil: "networkidle" });
await signin.getByLabel("Password").focus();
await signin.waitForTimeout(1100);
await signin.screenshot({ path: `${OUT}/auth-password-1280.png` });

const room = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await room.emulateMedia({ colorScheme: "light" });
await room.goto(`${BASE}/signin`, { waitUntil: "networkidle" });
await room.getByLabel("Email").fill("owner@sketchroom.test");
await room.getByLabel("Password").fill("sketchroom-dev-1");
await room.getByRole("button", { name: /sign in with email/i }).click();
await room.waitForURL((url) => url.pathname === "/", { timeout: 20000 }).catch(() => null);
await room.waitForTimeout(2000);

for (const [width, scheme] of [
  [1920, "light"],
  [1280, "dark"],
  [768, "light"],
]) {
  await room.setViewportSize({ width, height: width < 1280 ? 900 : 1000 });
  await room.emulateMedia({ colorScheme: scheme });
  await room.goto(`${BASE}/room/web-app`, { waitUntil: "networkidle" });
  await room.waitForTimeout(1600);
  await room.mouse.move(width * 0.42, 420);
  await room.screenshot({ path: `${OUT}/room-${width}-${scheme}.png` });
}

// Interactions: cursor glyph, sticky paper and colour, trail mode, spec panel.
await room.setViewportSize({ width: 1280, height: 800 });
await room.emulateMedia({ colorScheme: "light" });
await room.goto(`${BASE}/room/web-app`, { waitUntil: "networkidle" });
await room.waitForTimeout(1800);
await room.mouse.move(600, 430);
await room.mouse.move(650, 450, { steps: 8 });
await room.waitForTimeout(250);
await room.screenshot({ path: `${OUT}/cursor-1280.png` });

await room.getByRole("button", { name: /add sticky note/i }).click();
await room.waitForTimeout(700);
const note = room.locator('[class*="note"]').first();
const box = await note.boundingBox();
await room.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
await room.waitForTimeout(400);
await room.getByRole("button", { name: /sticky sage/i }).click();
await room.waitForTimeout(500);
await room.screenshot({ path: `${OUT}/sticky-1280.png` });

await room.getByRole("button", { name: /pointer trail mode/i }).click();
await room.mouse.move(300, 560);
for (let step = 0; step < 24; step += 1) {
  await room.mouse.move(300 + step * 14, 560 - Math.sin(step / 3) * 40);
  await room.waitForTimeout(12);
}
await room.screenshot({ path: `${OUT}/trail-1280.png` });

await room.getByRole("button", { name: "Spec", exact: true }).click();
await room.waitForTimeout(500);
await room.screenshot({ path: `${OUT}/spec-1280.png` });

await browser.close();
console.log("evidence captured");
