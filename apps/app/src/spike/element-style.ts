import type { SrStyle } from "@sketchroom/spec";
import { readToken } from "./scene";

export const STYLE_DEFAULTS: Required<SrStyle> = {
  radius: 12,
  border: 0,
  textSize: 16,
  textWeight: 500,
  align: "left",
  opacity: 1,
  shadow: true,
};

/** CSS vars the card reads. Numbers stay fluid; only their unit is added here. */
export function styleVars(style: SrStyle | undefined): Record<string, string> {
  const merged = { ...STYLE_DEFAULTS, ...style };
  return {
    "--block-radius": `${merged.radius}px`,
    "--block-border": `${merged.border}px`,
    "--block-text-size": `${merged.textSize}px`,
    "--block-text-weight": `${merged.textWeight}`,
    "--block-align": merged.align,
    "--block-opacity": `${merged.opacity}`,
    "--block-shadow": merged.shadow ? "var(--shadow-card)" : "none",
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

export function readableInk(fill: string) {
  return readToken(isDark(fill) ? "--paint-on-dark" : "--paint-on-light");
}
