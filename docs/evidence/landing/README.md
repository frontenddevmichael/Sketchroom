# Landing at the public root

Task: build the marketing sheet for visitors, inside the product app, in the
black-and-white drafting language. A visitor sees it at `/`; a session still gets
the dashboard there.

## What is on the page

- Sticky masthead on a hairline: wordmark, numbered index (002-005), `Sign in`,
  black pill `Start sketching`, and a progress rule that fills with page scroll.
  Under 72rem the nav becomes an `Index` sheet with numbered rows, both account
  actions, close and `aria-expanded`.
- 001 hero: three-line H1, lead, actions, a live block plate (typed cards, ring
  terminals, labelled wires, a dashed queue and two cursors) and a `Commit
  proposal` control that commits the queue and updates an `aria-live` line. The
  plate carries a small pointer tilt and a pointer-following glow. `PixelField`
  and `DitherField` ink cells under the pointer behind the copy.
- 002 process: a four-step vertical timeline (Sketch, Propose, Commit, Compile)
  with a scroll-drawn centre line and numbered nodes; the active step is tracked
  by the director via `data-active`.
- 003 compiler: the one inverted band; copy left, `AGENTS.md` sheet right, the
  Markdown lines revealing one by one.
- 004 commit: dashed, solid and ink cards with a role line.
- 005 questions: five numbered `<details>`.
- Closing plate with both actions, then the title-block footer and the real year.
- `Start sketching` enters `/signin?mode=create&next=%2F`.

## Motion

One scroll director (`useLandingMotion`) runs a single rAF loop and writes CSS
custom properties and data attributes; there is no animation library and no
scroll hijacking, so the page scrolls exactly as the browser wants.

- Sections, headings and lines blur and rise in on first intersection, with a
  short per-line stagger. Only `transform`, `filter` and `opacity` animate.
- The plate and the timeline get a small parallax shift from their position in
  the viewport; the plate also tilts toward the pointer.
- The process timeline's centre line draws with scroll (`--line`) and tracks the
  active step (`data-active`); reduced motion sets the line full.
- No pinned section and no sticky commit stack in this rebuild.
- `prefers-reduced-motion: reduce` removes the parallax, the tilt and every
  reveal, leaving all final states visible (timeline line full).

## Checks

- `pnpm typecheck`, `pnpm lint` (0 errors), `pnpm test` (75), `pnpm check:tokens`.
- axe (`node scripts/a11y.mjs http://127.0.0.1:5180/`): 0 violations at 375 and
  1280, light and dark.
- Chromium at 1280: the masthead progress rule scales with scroll; the commit
  toggle changes the caption and the card/wire weight; the CTA lands on
  `/signin?mode=create&next=%2F`; the mobile Index opens and closes; no console
  errors; no horizontal overflow at 375/768/1280/1920.
- Reduced motion: reveals show final states, timeline line full; frames show the
  final states.
- Frames: `{375,768,1280,1920}-{light,dark}.png`, plus `reduced-motion-light.png`.

## Limits

- The old WebGL scroll storyline is not rebuilt; the ink field, the plate and the
  scroll director carry the motion instead.
- Screenshots are Chromium at DPR 1 and the ink field needs a pointer, so its
  live state is only partly in the stills.
- Not checked: Safari/Firefox, the 1024 width, Lighthouse/LCP, legal pages and
  the SEO pass (both blocked on the domain).
