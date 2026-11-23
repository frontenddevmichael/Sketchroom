import type { SrStyle } from "@sketchroom/spec";
import { readToken } from "./scene";

/**
 * Presentation choices arrive as token names so the canvas stays inside the
 * design system, and the compiled spec never sees any of it.
 */
const RADIUS: Record<NonNullable<SrStyle["radius"]>, string> = {
  square: "0",
  soft: "var(--r-1)",
  card: "var(--r-3)",
  round: "var(--r-bento)",
};

const BORDER: Record<NonNullable<SrStyle["border"]>, string> = {
  hairline: "var(--stroke-ghost)",
  regular: "var(--stroke)",
  bold: "var(--stroke-bold)",
};

const TEXT_SIZE: Record<NonNullable<SrStyle["textSize"]>, string> = {
  tag: "var(--canvas-fs-tag)",
  small: "var(--canvas-fs-sm)",
  body: "var(--canvas-fs)",
  large: "var(--canvas-fs-lg)",
};

const TEXT_WEIGHT: Record<NonNullable<SrStyle["textWeight"]>, string> = {
  regular: "var(--fw-display)",
  medium: "var(--fw-ui)",
};

export const STYLE_DEFAULTS: Required<SrStyle> = {
  radius: "card",
  border: "hairline",
  textSize: "body",
  textWeight: "medium",
  align: "left",
};

/** CSS vars the card reads, with the design-system default filled in. */
export function styleVars(style: SrStyle | undefined): Record<string, string> {
  const merged = { ...STYLE_DEFAULTS, ...style };
  return {
    "--block-radius": RADIUS[merged.radius],
    "--block-border": BORDER[merged.border],
    "--block-text-size": TEXT_SIZE[merged.textSize],
    "--block-text-weight": TEXT_WEIGHT[merged.textWeight],
    "--block-align": merged.align,
  };
}

/** Relative luminance of a hex colour, to keep text readable on a custom fill. */
export function isDark(color: string) {
  const hex = color.replace("#", "");
  const pairs =
    hex.length === 3
      ? [...hex].map((part) => part + part)
      : [hex.slice(0, 2), hex.slice(2, 4), hex.slice(4, 6)];
  const [r = 0, g = 0, b = 0] = pairs.map((part) => Number.parseInt(part, 16) / 255);
  const channel = (value: number) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b) < 0.42;
}

/** Token size of a text style choice, as the engine's font size number. */
export function textPx(size: NonNullable<SrStyle["textSize"]>) {
  const token =
    size === "tag"
      ? "--canvas-fs-tag"
      : size === "small"
        ? "--canvas-fs-sm"
        : size === "large"
          ? "--canvas-fs-lg"
          : "--canvas-fs";
  return Number.parseFloat(readToken(token));
}

/** Ink for text sitting on a person-chosen fill. */
export function readableInk(fill: string) {
  return readToken(isDark(fill) ? "--paint-on-dark" : "--paint-on-light");
}
