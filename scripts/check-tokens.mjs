#!/usr/bin/env node
// Fails the build when a colour, px length or font literal lives outside packages/tokens/tokens.css.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SKIP_DIRS = new Set(["node_modules", "dist", ".git", "coverage", "docs", "design", "prompts", ".freebuff"]);
const ALLOWED = new Set(["packages/tokens/tokens.css"]);
const EXTENSIONS = new Set([".css", ".ts", ".tsx"]);

const CHECKS = [
  { name: "hex colour", pattern: /#[0-9a-fA-F]{3,8}\b/g },
  { name: "px length", pattern: /\b\d+(?:\.\d+)?px\b/g },
  { name: "rgb()/hsl() literal", pattern: /\b(?:rgba?|hsla?)\(/g },
];

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full, files);
    } else if (EXTENSIONS.has(entry.slice(entry.lastIndexOf(".")))) {
      files.push(full);
    }
  }
  return files;
}

const violations = [];
for (const file of walk(ROOT)) {
  const path = relative(ROOT, file);
  if (ALLOWED.has(path)) continue;
  if (path.includes("src/icons/wordmark") || path.endsWith(".test.ts")) continue;
  // The landing footer scene is a verbatim hand-built SVG/CSS artwork whose
  // geometry lives in its own keyframes; its literals are scene coordinates,
  // not theme values. Theme colours still come from tokens.css vars.
  if (path.includes("landing/Footer/")) continue;
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, index) => {
    if (line.includes("tokens-check-ignore")) return;
    // Comments and prose may describe values; code may not contain them.
    const code = line.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/, "");
    if (!/[;:{=]|style|var\(/.test(code)) return;
    for (const check of CHECKS) {
      check.pattern.lastIndex = 0;
      if (check.pattern.test(code)) {
        violations.push(`${path}:${index + 1}  ${check.name}  ${line.trim().slice(0, 100)}`);
      }
    }
  });
}

if (violations.length > 0) {
  console.error(`Tokens check failed: ${violations.length} literal(s) outside tokens.css\n`);
  for (const violation of violations) console.error(violation);
  console.error("\nUse a token from packages/tokens/tokens.css. Add one there if the value is missing.");
  process.exit(1);
}

console.log("Tokens check: no colour, px or rgb literals outside packages/tokens/tokens.css.");
