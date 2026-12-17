/**
 * System paint follows the theme; a person's custom colour is data and never
 * moves (docs/04 section 47: "System paint stays token ink").
 *
 * Engine elements hold literal colours, so a theme toggle has to rewrite the
 * ones that were resolved in the previous theme. These helpers plan that
 * rewrite without touching the DOM: the caller resolves the tokens, applies
 * the plan through `revise` (fresh versions, so sync saves it) and lets an
 * untouched custom hex fall straight through the map.
 */

/** What `retintPlan` reads off an element: engine paint plus card paint. */
export type PaintedElement = {
  id: string;
  strokeColor?: string | null;
  backgroundColor?: string | null;
  customData?: Record<string, unknown> | null;
};

export type ElementPatch = {
  strokeColor?: string;
  backgroundColor?: string;
  customData?: Record<string, unknown>;
};

/** The token values that are ink in one theme and something else in the other. */
export const SYSTEM_PAINT_TOKENS = [
  "--ink",
  "--ink-2",
  "--ink-3",
  "--paper",
  "--surface",
  "--tile",
] as const;

/** Resolves a paint name: a token reads from CSS, a literal passes through. */
export function resolveColor(name: string, read: (token: string) => string): string {
  if (name === "--transparent") return "transparent";
  return name.startsWith("--") ? read(name) : name;
}

/**
 * old value → new value for every system token that actually differs between
 * the two resolved themes. Theme-independent values (sticky papers, a custom
 * hex) never enter the map, so they are never rewritten.
 */
export function buildSystemMap(
  from: Readonly<Record<string, string>>,
  to: Readonly<Record<string, string>>,
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const [token, oldValue] of Object.entries(from)) {
    const newValue = to[token];
    if (oldValue && newValue && oldValue !== newValue) map[oldValue] = newValue;
  }
  return map;
}

type SrPaint = { paint?: { stroke?: string; fill?: string } };

/**
 * id → replacement fields for each element wearing the previous theme's system
 * paint. Elements with no system colour are absent from the plan, which is
 * what keeps custom colours out of the rewrite.
 */
export function retintPlan(
  elements: readonly PaintedElement[],
  map: Readonly<Record<string, string>>,
): Map<string, ElementPatch> {
  const plan = new Map<string, ElementPatch>();
  if (Object.keys(map).length === 0) return plan;
  for (const element of elements) {
    const patch: ElementPatch = {};
    const stroke = element.strokeColor ? map[element.strokeColor] : undefined;
    const background = element.backgroundColor ? map[element.backgroundColor] : undefined;
    if (stroke) patch.strokeColor = stroke;
    if (background) patch.backgroundColor = background;

    const sr = element.customData?.sr as SrPaint | undefined;
    const paint = sr?.paint;
    const paintStroke = paint?.stroke ? map[paint.stroke] : undefined;
    const paintFill = paint?.fill ? map[paint.fill] : undefined;
    if (sr && (paintStroke || paintFill)) {
      const nextPaint = { ...paint };
      if (paintStroke) nextPaint.stroke = paintStroke;
      if (paintFill) nextPaint.fill = paintFill;
      patch.customData = { ...element.customData, sr: { ...sr, paint: nextPaint } };
    }

    if (Object.keys(patch).length > 0) plan.set(element.id, patch);
  }
  return plan;
}
