# Landing at the public root

Task: build the marketing sheet for visitors, inside the product app, in the
black-and-white drafting language. A visitor sees it at `/`; a session still gets
the dashboard there.

## What is on the page

- Sticky masthead on a hairline: wordmark, numbered index (`002 The sheet`,
  `003 Questions`), `Sign in`, black pill `Start sketching`, and a progress rule
  that fills with page scroll. Under 72rem the nav becomes an `Index` sheet with
  numbered rows, both account actions, close and `aria-expanded`.
- 001 hero: three-line H1, one short lead, actions, a live block plate (typed
  cards, ring terminals, labelled wires, a dashed queue and two cursors) and a
  `Commit proposal` control that commits the queue and updates an `aria-live`
  line. The plate carries a small pointer tilt. `PixelField` and `DitherField`
  ink cells under the pointer behind the copy.
- 002 the sheet (`#method`): one scroll film instead of three stacked sections.
  A sticky panel holds one canvas with `SHEET 001 · ONE WIRE` rails and a
  `01 / 04` counter. Scroll scrubs one story: the three blocks and their
  labelled wires draw on; a dashed queue arrives with a `PROPOSED` pill and the
  collaborator cursor; a person commits it, so the queue and tag turn to solid
  ink and the cursor leaves; the drawing clears and the `AGENTS.md` sheet takes
  the stage with a `COMPILED` stamp. A four-tick foot names each state in one
  line; the active tick is inked. Under 48rem a portrait scene stacks the four
  blocks in one column so the labels stay readable.
- 003 questions: five numbered `<details>` with short answers.
- Footer title block with the index, account actions and the real year.

## Motion

Two small rAF loops, no animation library, no scroll hijacking.

- The scroll director (`useLandingMotion`) writes `data-reveal`,
  `--page-progress` and `data-scrolled`.
- The film (`Story.tsx`) writes `--draw-a/b/c`, `--queue`, `--commit` and
  `--spec` on the section from its scroll position, and `data-chapter` for the
  counter and the chapter foot. The panel is sticky, the page scroll is native.
- The commit is a weight change: the dashed queue and its `PROPOSED` pill fade
  out as the solid queue and `COMMITTED` pill fade in on the same two-element
  pair, so it reads as a settle, not a swap.
- Reveals blur and rise in once; the plate tilts toward the pointer. Only
  transform, filter, opacity and colour animate.
- `prefers-reduced-motion: reduce`: the film goes static (section height auto,
  sticky off, all four chapter lines visible, compiled state shown), reveals and
  the tilt are removed.

## Checks

- `pnpm typecheck`, `pnpm lint` (0 errors), `pnpm test` (78), `pnpm check:tokens`.
- axe (`node scripts/a11y.mjs http://127.0.0.1:5180/`): 0 violations at 375 and
  1280, light and dark.
- Chromium at 1280 and 375, light and dark: all four chapters of the film seen,
  the counter and foot follow the scroll, the stage keeps one height while the
  scene changes, no horizontal overflow at 375/768/1280/1920.
- Reduced motion (Playwright, `reducedMotion: "reduce"` at 1280): section height
  auto, sticky `static`, all four chapter line opacities `1`, `--spec` `1`, brief
  visible, no horizontal overflow.
- Frames: `hero-{375,768,1280,1920}-{light,dark}.png` (first screen) and
  `story-{375,768,1280,1920}-{light,dark}.png` (the film at Compile), plus
  `reduced-motion-light.png`. The film is scroll-driven, so a full-page still
  cannot show it; the frames are captured at that scroll position.

## Limits

- Screenshots are Chromium at DPR 1 and the ink field needs a pointer, so its
  live state is only partly in the stills.
- The film has no click path; the state follows scroll only, which keeps it
  honest as a story but means a keyboard user scrubs with normal page keys.
- Not checked: Safari/Firefox, the 1024 width, Lighthouse/LCP, legal pages and
  the SEO pass (both blocked on the domain).
