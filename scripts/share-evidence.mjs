#!/usr/bin/env node
// Proves the share loop end to end: owner opens Share on a room card, creates
// an invite link, a signed-out visitor sees the accept sheet, a brand-new
// account joins through it, and the room appears under Shared with me.
// Captures frames + runs axe on the dialog and accept page states.
// Usage: node scripts/share-evidence.mjs   (BASE env overrides the origin)
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://127.0.0.1:5176";
const OUT = "docs/evidence/dashboard-rebuild";
mkdirSync(OUT, { recursive: true });

const executablePath = ["/usr/bin/chromium", "/usr/bin/google-chrome"].find(Boolean);
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
const problems = [];

async function shoot(page, file) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await page.screenshot({ path: file, fullPage: true });
      console.log(`wrote ${file}`);
      return;
    } catch (error) {
      console.log(`screenshot retry ${attempt} (${file}): ${String(error).split("\n")[0]}`);
      await page.waitForTimeout(800);
    }
  }
  throw new Error(`screenshot failed after retries: ${file}`);
}

async function signInFresh(page) {
  await page.goto(`${BASE}/signin`, { waitUntil: "networkidle", timeout: 30000 });
  await page.getByRole("textbox", { name: "Email" }).fill("owner@sketchroom.test");
  await page.getByRole("textbox", { name: "Password" }).fill("sketchroom-dev-1");
  await page.getByRole("button", { name: /log in|sign in/i }).first().click();
  await page.waitForURL((url) => url.pathname === "/", { timeout: 30000 });
  await page.waitForTimeout(1200);
}

// --- Owner: open share, create a link ---------------------------------------
const ownerCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const owner = await ownerCtx.newPage();
owner.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
owner.on("console", (m) => {
  if (m.type() === "error") problems.push(`console: ${m.text()}`);
});
await signInFresh(owner);

await owner.getByRole("button", { name: /^Share / }).first().waitFor({ timeout: 20000 });
const sharedRoomName = (
  await owner.getByRole("button", { name: /^Share / }).first().getAttribute("aria-label")
)?.replace(/^Share /, "");
await owner.getByRole("button", { name: /^Share / }).first().click();
await owner.getByRole("dialog").waitFor({ state: "visible", timeout: 10000 });
await owner.waitForTimeout(1000);
await shoot(owner, `${OUT}/share-1280-light.png`);

await owner.getByRole("textbox", { name: /email \(optional\)/i }).fill("teammate@studio.com");
await owner.getByRole("button", { name: /create invite link/i }).click();
const linkInput = owner.getByRole("textbox", { name: "Invite link" });
await linkInput.waitFor({ state: "visible", timeout: 15000 });
const inviteUrl = await linkInput.inputValue();
const invitePath = new URL(inviteUrl).pathname;
console.log("invite path:", invitePath);
await owner.waitForTimeout(600);
await shoot(owner, `${OUT}/share-1280-light-link.png`);

// Dark + mobile dialog frames.
await owner.goto(`${BASE}/?theme=dark`, { waitUntil: "networkidle", timeout: 30000 });
await owner.waitForTimeout(1200);
await owner.getByRole("button", { name: /^Share / }).first().waitFor({ timeout: 20000 });
await owner.getByRole("button", { name: /^Share / }).first().click();
await owner.getByRole("dialog").waitFor({ state: "visible", timeout: 10000 });
await owner.waitForTimeout(1000);
await shoot(owner, `${OUT}/share-1280-dark.png`);

await owner.setViewportSize({ width: 375, height: 812 });
await owner.goto(`${BASE}/?theme=light`, { waitUntil: "networkidle", timeout: 30000 });
await owner.waitForTimeout(1200);
await owner.getByRole("button", { name: /^Share / }).first().waitFor({ timeout: 20000 });
await owner.getByRole("button", { name: /^Share / }).first().click();
await owner.getByRole("dialog").waitFor({ state: "visible", timeout: 10000 });
await owner.waitForTimeout(1000);
await shoot(owner, `${OUT}/share-375-light.png`);
await ownerCtx.close();

// --- Signed-out visitor sees the accept sheet --------------------------------
const anonCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const anon = await anonCtx.newPage();
anon.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
await anon.goto(inviteUrl, { waitUntil: "networkidle", timeout: 30000 });
await anon.getByRole("button", { name: /sign in to join/i }).waitFor({ timeout: 20000 });
await anon.waitForTimeout(1000);
await shoot(anon, `${OUT}/invite-signedout-1280-light.png`);
await anon.goto(`${inviteUrl}?theme=dark`, { waitUntil: "networkidle", timeout: 30000 });
await anon.getByRole("button", { name: /sign in to join/i }).waitFor({ timeout: 20000 });
await anon.waitForTimeout(1000);
await shoot(anon, `${OUT}/invite-signedout-1280-dark.png`);
await anonCtx.close();

// --- New account joins through the link --------------------------------------
const inviteeCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const invitee = await inviteeCtx.newPage();
invitee.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
const inviteeEmail = `invitee-${Date.now()}@sketchroom.test`;
await invitee.goto(`${BASE}/signin?mode=create&next=${encodeURIComponent(invitePath)}`, {
  waitUntil: "networkidle",
  timeout: 30000,
});
await invitee.getByRole("textbox", { name: "Name" }).fill("Invitee Tester");
await invitee.getByRole("textbox", { name: "Email" }).fill(inviteeEmail);
await invitee.getByRole("textbox", { name: "Password" }).fill("sketchroom-invite-1");
await invitee.getByRole("button", { name: /^create account$/i }).click();
await invitee.waitForURL((url) => url.pathname === invitePath, { timeout: 30000 });
await invitee.getByRole("button", { name: /join room/i }).waitFor({ timeout: 20000 });
await invitee.waitForTimeout(1000);
await shoot(invitee, `${OUT}/invite-joined-1280-light.png`);

await invitee.getByRole("button", { name: /join room/i }).click();
await invitee.waitForURL((url) => /^\/room\//.test(url.pathname), { timeout: 30000 });
console.log("joined, landed on:", invitee.url());
await invitee.goto(`${BASE}/shared?theme=light`, { waitUntil: "networkidle", timeout: 30000 });
await invitee.waitForTimeout(1500);
await shoot(invitee, `${OUT}/shared-after-join-1280-light.png`);
console.log(
  "shared page text includes room:",
  (await invitee.locator("body").innerText()).includes(sharedRoomName ?? ""),
);
await inviteeCtx.close();

// --- Axe: share dialog (owner, light) + signed-out accept (light/dark) -------
const axeSource = readFileSync(new URL("../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
let failures = 0;
async function axe(page, label) {
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () =>
    // eslint-disable-next-line no-undef
    await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    }),
  );
  const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  failures += blocking.length;
  console.log(`axe ${label}: ${blocking.length} serious/critical (${results.violations.length} total)`);
  for (const violation of blocking) {
    console.log(`  [${violation.impact}] ${violation.id} — ${violation.help}`);
    for (const node of violation.nodes.slice(0, 3)) console.log(`    ${node.target.join(" ")}`);
  }
}

const axeCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const axePage = await axeCtx.newPage();
await signInFresh(axePage);
await axePage.getByRole("button", { name: /^Share / }).first().waitFor({ timeout: 20000 });
await axePage.getByRole("button", { name: /^Share / }).first().click();
await axePage.getByRole("dialog").waitFor({ state: "visible", timeout: 10000 });
await axePage.waitForTimeout(800);
await axe(axePage, "share-dialog light 1280");

const anon2 = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
// The first token was consumed by the invitee join above; mint a fresh one.
await axePage.keyboard.press("Escape");
await axePage.waitForTimeout(600);
await axePage.getByRole("button", { name: /^Share / }).first().waitFor({ timeout: 20000 });
await axePage.getByRole("button", { name: /^Share / }).first().click();
await axePage.getByRole("dialog").waitFor({ state: "visible", timeout: 10000 });
await axePage.getByRole("button", { name: /create invite link/i }).click();
const freshInput = axePage.getByRole("textbox", { name: "Invite link" });
await freshInput.waitFor({ state: "visible", timeout: 15000 });
const freshInviteUrl = await freshInput.inputValue();
console.log("fresh invite for axe:", new URL(freshInviteUrl).pathname);
await axeCtx.close();
await anon2.goto(freshInviteUrl, { waitUntil: "networkidle", timeout: 30000 });
await anon2.getByRole("button", { name: /sign in to join/i }).waitFor({ timeout: 20000 });
await axe(anon2, "invite signed-out light 1280");
await anon2.goto(`${freshInviteUrl}?theme=dark`, { waitUntil: "networkidle", timeout: 30000 });
await anon2.getByRole("button", { name: /sign in to join/i }).waitFor({ timeout: 20000 });
await axe(anon2, "invite signed-out dark 1280");

await browser.close();
if (problems.length) {
  console.log("\npage problems:");
  for (const p of problems.slice(0, 10)) console.log(`  ${p}`);
}
console.log(`\naxe serious/critical groups: ${failures}`);
process.exit(failures > 0 ? 1 : 0);
