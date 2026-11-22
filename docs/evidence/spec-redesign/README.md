# Spec panel redesign

Owner direction: shadows over borders, more visuals than text. The sheet read as a
settings form: a two-by-two grid of text tabs, four label/value rows and hairlines.

## What changed

- **Head**: title, a compile-state chip (`Clean`, or `n warnings` with a
  `--danger` dot) and expand. The `n components` text is gone; the ring carries
  the total.
- **Section rail**: six glyph tabs behind one tinted pill. The label is the
  accessible name and the tooltip; the active tab is the only black fill.
- **Overview is a picture**: a ring of committed ink against a dashed draft arc
  with the total inside, a four-row legend (Committed, Proposed, Links, Tasks)
  that absorbs the old stat rows, and a strip of block-type glyphs with counts.
- **Rows became cards**: components carry a glyph tile and name plus their
  responsibility; connections read `glyph from → REL → to glyph`; tasks carry a
  pending mark and title (the task id text is gone). Hairline separators are
  replaced by tinted cards, so nothing in the sheet is divided by a border.
- Warnings are tinted cards with a danger inset edge; the clean case prints no
  sentence at all.
- `docs/04-CANVAS-AND-TOOLS-SPEC.md` §7 documents the new sheet.

## Checks run (headless Chromium)

- Overview, Components, Connections and Tasks all render without horizontal
  overflow; panel heights 557 / 386 / 684 px at 1280x900, no internal scrolling.
- Every tab is reachable by name (`getByRole("tab", { name })`), so the icon-only
  rail keeps an accessible name.
- axe: 0 violations at 375 and 1280, light and dark.
- Gates: typecheck, lint, tokens, 57 tests, app build.

## Limits

- Sections are still single-column lists; there is no inline edit in the sheet
  (editing lives in the block inspector).
- The ring counts committed components against proposed items, not tasks.
- Screens: `room-{375,768,1280,1920}-{light,dark}.png`,
  `tab-{overview,components,connections,tasks}.png`, `tab-components-375.png`.
