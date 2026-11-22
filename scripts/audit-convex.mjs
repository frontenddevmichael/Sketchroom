#!/usr/bin/env node
// Lists exported Convex functions and reports any without an `args` validator.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../convex/", import.meta.url).pathname;
const files = readdirSync(root).filter(
  (file) => file.endsWith(".ts") && !file.endsWith(".test.ts") && !file.endsWith(".d.ts"),
);

const kinds = ["query", "mutation", "action", "internalQuery", "internalMutation", "internalAction"];
const rows = [];
const missing = [];

for (const file of files) {
  const source = readFileSync(join(root, file), "utf8");
  const pattern = new RegExp(`export const (\\w+) = (${kinds.join("|")})\\(`, "g");
  for (const match of source.matchAll(pattern)) {
    const [, name, kind] = match;
    const window = source.slice(match.index, match.index + 600);
    const hasArgs = window.includes("args:");
    rows.push({ module: file.replace(/\.ts$/, ""), name, kind, hasArgs });
    if (!hasArgs) missing.push(`${file}:${name} (${kind})`);
  }
}

rows.sort((a, b) => a.module.localeCompare(b.module) || a.name.localeCompare(b.name));

console.log(`${rows.length} exported functions.`);
for (const row of rows) {
  console.log(`  ${row.module}.${row.name}  ${row.kind}  args=${row.hasArgs ? "yes" : "NO"}`);
}

if (missing.length > 0) {
  console.error(`\nFunctions without args validators:\n${missing.join("\n")}`);
  process.exit(1);
}
console.log("\nEvery exported function declares args validators.");
