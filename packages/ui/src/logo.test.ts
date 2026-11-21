import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MARK_DOT, MARK_PATHS } from "./icons/mark-paths";

const root = join(__dirname, "..", "..", "..");

describe("logo mark", () => {
  it("matches design/logo/mark.svg exactly", () => {
    const source = readFileSync(join(root, "design", "logo", "mark.svg"), "utf8");
    const svg = source.replace(/<metadata>[\s\S]*?<\/metadata>/g, "");

    const paths = [...svg.matchAll(/<path\s+([^>]*?)\/>/g)].map((match) => match[1] ?? "");
    expect(paths).toHaveLength(MARK_PATHS.length);

    paths.forEach((attributes, index) => {
      const d = /d="([^"]+)"/.exec(attributes)?.[1];
      const dashed = /stroke-dasharray="([^"]+)"/.exec(attributes)?.[1];
      expect(d).toBe(MARK_PATHS[index]?.d);
      if (MARK_PATHS[index]?.dash) {
        expect(dashed).toBe("1 5.2");
      } else {
        expect(dashed).toBeUndefined();
      }
    });

    const dot = /<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/.exec(svg);
    expect(dot).not.toBeNull();
    expect(Number(dot?.[1])).toBe(MARK_DOT.cx);
    expect(Number(dot?.[2])).toBe(MARK_DOT.cy);
    expect(Number(dot?.[3])).toBe(MARK_DOT.r);
  });
});
