import { newElementWith } from "@excalidraw/excalidraw";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";

/**
 * A changed copy with a fresh version. The engine only bumps versions for edits
 * it makes itself, and sync merges on version (docs/01 section 4), so every
 * write this app performs on its own must bump explicitly or it is not saved.
 */
export function revise(
  element: OrderedExcalidrawElement,
  updates: Record<string, unknown>,
): OrderedExcalidrawElement {
  return newElementWith(element, updates as never) as OrderedExcalidrawElement;
}
