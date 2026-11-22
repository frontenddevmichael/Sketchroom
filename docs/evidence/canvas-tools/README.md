# Canvas controls pass (canvas style, shapes, notes, connections)

Owner direction: prefer shadows over borders, more visuals than text, and give the
canvas real controls (paint, shapes, sticky notes, selection, connections).

## What changed

- Block cards drop the border for a two-step shadow (`--shadow-card`). Only the
  proposed state keeps a hairline, dashed, so line weight still means state.
- Cards show their connection count as marks, not a number.
- Dock is grouped: Select, Hand, Connect, then Rectangle / Ellipse / Diamond,
  then Text, Pen, Frame, then Sticky note, Typed block, Canvas style.
- Connect draws an arrow; when both ends land on blocks it becomes a typed
  connector (ring terminals, pill label, relation from the style panel). Pairs
  that already have that relation are refused with a note.
- Sticky notes are engine rectangles with a bound label, a shadow plane in
  `BlockLayer`, and their text mirrored into `sr.name`, so each note compiles into
  a spec requirement and task.
- Canvas style dialog (solid sheet): ink-step stroke and fill swatches, three
  widths, and the connector relation. Choices apply to the current selection and
  to the next shape drawn.
- Typed-block palette entries now carry the same glyphs as the cards.

## Checks run (headless Chromium, 1280x900)

- Sticky note: Tasks 5 -> 6, Connections unchanged.
- Connect a new pair (Rooms -> Compile jobs, relation calls): Connections 3 -> 4,
  arrow replaced by a routed connector with a `calls ···` pill.
- Connect an existing pair (Web app -> Room API, calls): refused, Connections
  stay 3.
- Selection still opens the block inspector; style dialog opens and accepts paint.
- axe: 0 violations at 375 and 1280, light and dark. Gates: typecheck, lint,
  tokens, 57 tests, app build.

## Limits and open decision

- **Colour stays monochrome.** The paint panel offers ink steps, paper, tile and
  surface. Arbitrary hues would break the locked monochrome rule (`--danger` is the
  only hue). Unlocking user-chosen colours is a system change: say so and it can
  be done deliberately (token layer, contrast checks, spec).
- Selection is the engine marquee; there is no lasso or same-type selector yet.
- Freehand and frames are still engine defaults; their colour goes through the
  paint panel, but they never enter the spec.
- Screenshots: `room-{375,768,1280,1920}-{light,dark}.png`, `room-sticky-light.png`,
  `connect-new-pair.png`, `style-panel-light.png`.
