/**
 * What the canvas pointer shows at one point (docs/04 section 9). The paper
 * hides the system cursor, so exactly one pointer is ever visible:
 * - "spear": our arrowhead, the normal state.
 * - "engine": the canvas wrote a cursor it needs (resize, rotate, pan, text,
 *   crosshair), so the browser draws that one and our arrowhead hides.
 * - "hidden": no pointer; outside the canvas, or a text field owns the caret.
 */
export type PointerMode = "spear" | "engine" | "hidden";

/** Cursors that mean "nothing special here", so our arrowhead shows instead. */
const NEUTRAL = new Set(["", "none", "auto", "default"]);

export function pointerMode(input: {
  /** The element under the pointer belongs to the canvas surface. */
  onCanvas: boolean;
  /** A text field owns the caret under or at the pointer. */
  editing: boolean;
  /** Computed cursor of the element under the pointer. */
  cursor: string;
}): PointerMode {
  if (!input.onCanvas || input.editing) return "hidden";
  return NEUTRAL.has(input.cursor.trim().toLowerCase()) ? "spear" : "engine";
}
