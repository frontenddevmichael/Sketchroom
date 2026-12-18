#!/usr/bin/env node
/** Local dev: the Astro landing on :4321 and the product app on :5173/app/. */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

const targets = [
  { name: "site", filter: "@sketchroom/site" },
  { name: "app", filter: "@sketchroom/app" },
];

const children = targets.map(({ name, filter }) =>
  spawn(pnpm, ["--filter", filter, "dev"], { cwd: ROOT, stdio: "inherit" }).on(
    "exit",
    (code, signal) => {
      if (signal) return;
      if (code !== 0) process.exitCode = code ?? 1;
    },
  ),
);

let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  for (const child of children) child.kill("SIGTERM");
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
