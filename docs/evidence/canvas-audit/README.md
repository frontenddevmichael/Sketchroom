# Canvas language pass (B3 follow-up)

Rebuild of the room canvas so it matches `docs/04-CANVAS-AND-TOOLS-SPEC.md` and
`design/SKILL.md`, instead of the plain engine output.

## What changed

- Blocks are cards: 12px radius, `--surface` fill, hairline border, type tile with
  glyph, name, responsibility. Proposed blocks are dashed 1px with no fill.
- Cards are drawn in `apps/app/src/spike/BlockLayer.tsx`, under the engine canvas,
  scaled with the view. Reason: the engine paints multi-element selections in a
  fixed blue and cannot mix type sizes inside one element. Each block stays a
  single engine element, so selection is ink with eight handles, dragging and
  connector bindings still work, and the compiler still reads `customData.sr`.
- The engine body is filled with `--canvas-hit` (1% ink). A hollow rectangle is
  only hit near its stroke, so clicks in the middle of a card started a marquee.
- Connectors are single arrows with `circle_outline` heads (ring terminals) and the
  relation as a midpoint label pill (`calls ···`), routed orthogonally.
- Selection colour is set inline from the resolved `--ink` token on the engine
  root; `--color-selection` on an ancestor does not reach it.
- Zoom column moved below the spec panel, where it no longer collides with it or
  with the canvas content. On mobile the room header is one row.

## Evidence

`room-{375,768,1280,1920}-{light,dark}.png`, `selection-light.png`.
axe: 0 violations at 375 and 1280 in both themes. Reduced motion uses the same
final states (no animation was added).

## Known limits

- Block cards live in the DOM, so a future PNG/SVG canvas export must render the
  cards itself; the engine scene holds the geometry and state, not the card type.
- The engine's multi-element selection (marquee, or two blocks at once) still uses
  its own blue outline; single selections are ink.
- Mobile still stacks the spec sheet over the canvas; the bottom-sheet toggle and
  the inspector/sheet split are unchanged and still open work.
