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
- 002 process: "How a sketch becomes a brief." A stage panel and four chapters
  that reuse the 004 pattern. One wire carries the story: solid, then dashed and
  tagged `PROPOSED`, then an ink `COMMITTED` pill, then the `AGENTS.md` sheet
  replaces the drawing at Compile. Four option rows pick the step; the stage
  counter and the mono note follow.
- 003 compiler: the one inverted band; copy left, `AGENTS.md` sheet right, the
  Markdown lines revealing one by one.
- 004 commit: dashed, solid and ink cards with a role line.
- 005 questions: five numbered `<details>`.
- Footer (`Footer/`): the footer is a working port, full bleed. Water and a
  dock wall in front, a container ship at the berth, container stacks on the quay (blocks,
  with one dashed proposal), a portal crane over the ship and a jib crane in
  the yard. A 16s loop: the portal crane lifts a dashed container off the ship,
  travels, sets it down and the box turns solid on the stack; the deck slot
  reopens and the loop restarts. Trees line the far quay, four gulls drift, a
  buoy bobs beside three pilings, and the ship carries a mast flag. Below the
  caption, a story band (`Fig. 003 · What the quay is for`) states the goal:
  drawn in ink, questioned in dashes, committed by a person, compiled into a
  brief any agent can build from. The drawing fills the width and crops from the
  right so the ship and the working crane always show. The closing ground sits
  on the near quay: the caption (`Fig. 002 · The quay`, the beat, the real
  revision), the link index, `Start with one block.` and the copyright year,
  with the wordmark cropped to the bottom edge and linked home. The near quay
  uses the drawing's dock tone and dot grid, so it reads as one place. The scene pauses when off screen; under 48rem it crops to the
  ship and the working crane.
- `Start sketching` enters `/signin?mode=create&next=%2F`.

## Motion

One scroll director (`useLandingMotion`) runs a single rAF loop and writes CSS
custom properties and data attributes; there is no animation library and no
scroll hijacking, so the page scrolls exactly as the browser wants.

- Sections, headings and lines blur and rise in on first intersection, with a
  short per-line stagger. Only `transform`, `filter` and `opacity` animate.
- The plate gets a small parallax shift from its position in the viewport; the
  plate also tilts toward the pointer.
- The process stage changes state in CSS, on click: node weight, wire weight,
  the `PROPOSED`/`COMMITTED` tag, the compiled sheet, and a keyed `aria-live`
  note that fades in per step.
- The port footer runs on one CSS clock (`--T`, 16s): trolley, hoist, cable,
  container fades and the caption beats. No JS animation loop; an
  IntersectionObserver pauses it off screen.
- `prefers-reduced-motion: reduce` removes the parallax, the tilt and every
  reveal, and turns off the stage and row transitions; all final states show.

## Checks

- `pnpm typecheck`, `pnpm lint` (0 errors), `pnpm test` (78), `pnpm check:tokens`.
- axe (`node scripts/a11y.mjs http://127.0.0.1:5180/`): 0 violations at 375 and
  1280, light and dark.
- Chromium at 1280: the masthead progress rule scales with scroll; the commit
  toggle changes the caption and the card/wire weight; the CTA lands on
  `/signin?mode=create&next=%2F`; the mobile Index opens and closes; no console
  errors; no horizontal overflow at 375/768/1280/1920.
- Process stage: all four phases picked in Chromium at 1280 and 375, light and
  dark; the wire, tag and compiled sheet change without layout shift.
- Reduced motion: reveals show final states, the stage note has no animation and
  the tag has no transition; page has no horizontal overflow. The port holds
  the committed frame (`animation-name: none`, crane at the yard, box on the
  stack, caption on `You commit`).
- Frames: `kit-{375,768,1280,1920}-{light,dark}.png` (whole page),
  `footer-{375,768,1280,1920}-{light,dark}.png` (the port at rest on its first
  frame), `footer-reduced-motion-light.png`, plus `reduced-motion-light.png`.

## Limits

- The old WebGL scroll storyline is not rebuilt; the ink field, the plate and the
  scroll director carry the motion instead.
- Screenshots are Chromium at DPR 1 and the ink field needs a pointer, so its
  live state is only partly in the stills.
- Not checked: Safari/Firefox, the 1024 width, Lighthouse/LCP, legal pages and
  the SEO pass (both blocked on the domain).
