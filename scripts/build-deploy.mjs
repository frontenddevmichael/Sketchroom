#!/usr/bin/env node
/**
 * Production build for the single-origin deployment.
 *
 * The marketing site owns the root (`/`), and the product app is emitted
 * under `/app/` on the same origin. `vercel.json` rewrites `/app/*` SPA
 * routes to `/app/index.html`; every other path resolves to the static Astro
 * files, so first-time visitors always get the landing page.
 */
import { execFileSync } from "node:child_process";
import { cp, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const SITE = fileURLToPath(new URL("../apps/site/dist", import.meta.url));
const APP = fileURLToPath(new URL("../apps/app/dist", import.meta.url));
const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

function run(args) {
  execFileSync(pnpm, args, { cwd: ROOT, stdio: "inherit" });
}

run(["--filter", "@sketchroom/site", "build"]);
run(["--filter", "@sketchroom/app", "build"]);

await rm(DIST, { recursive: true, force: true });
await cp(SITE, DIST, { recursive: true });
await cp(APP, `${DIST}/app`, { recursive: true });
console.log("Built dist/: landing at / and the app at /app/");
