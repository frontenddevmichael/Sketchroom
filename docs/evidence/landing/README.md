# Landing at the public root

Task: build the marketing sheet for visitors, inside the product app, in the
black-and-white drafting language. A visitor sees it at `/`; a session still gets
the dashboard there.

## What is on the page

- Sticky masthead on a hairline: wordmark, numbered index (002-006), `Sign in`,
  black pill `Start sketching`, and a progress rule that fills with page scroll.
  Under 72rem the nav becomes an `Index` sheet with numbered rows, both account
  actions, close and `aria-expanded`.
- 001 hero: three-line H1, lead, actions, fact line, a live block plate (typed
  cards, ring terminals, labelled wires, a dashed queue and two cursors) and a
  `Commit proposal` control that commits the queue and updates an `aria-live`
  line. The plate carries a small pointer tilt and a pointer-following glow.
  `PixelField` inks cells under the pointer behind the copy.
- 002 method: pinned for three stages. The steps light in turn (Sketch, Propose,
  Commit) while one three-layer SVG figure moves from the plan to a dashed
  proposed queue with the AI cursor to a solid committed queue with a check.
  A three-segment progress rule tracks the stage.
- 003 compiler: the one inverted band; copy left, `AGENTS.md` sheet right, the
  Markdown lines revealing one by one.
- 004 commit: dashed, solid and ink cards that stack under a fixed offset as the
  page scrolls, plus the role line.
- 005 price: ledger from `config/pricing.ts`, provisional footnote, Paystack,
  the free grant. `Buy` enters `/signin?next=%2Fcredits`.
- 006 questions: five numbered `<details>`.
- Closing plate with both actions, a dashed rule that stretches as it arrives,
  then the title-block footer and the real year.
- `Start sketching` enters `/signin?mode=create&next=%2F`.

## Motion

One scroll director (`useLandingMotion`) runs a single rAF loop and writes CSS
custom properties and data attributes; there is no animation library and no
scroll hijacking, so the page scrolls exactly as the browser wants.

- Sections, headings and lines blur and rise in on first intersection, with a
  short per-line stagger. Only `transform`, `filter` and `opacity` animate.
- The plate and the pinned figure get a small parallax shift from their position
  in the viewport; the plate also tilts toward the pointer.
- The method section pins for 280svh and steps `data-stage` 0 to 2; the figure
  layers cross-fade with blur.
- The commit cards use sticky offsets (88, 216, 344) so earlier cards keep their
  header and title visible under the next one.
- The state tape drifts slowly; it pauses for reduced motion.
- `prefers-reduced-motion: reduce` removes the pin (the method becomes a static
  column), the parallax, the tilt, the tape loop and every reveal, leaving all
  final states visible.

## Checks

- `pnpm typecheck`, `pnpm lint` (0 errors), `pnpm test` (75), `pnpm check:tokens`.
- axe (`node scripts/a11y.mjs http://127.0.0.1:5180/`): 0 violations at 375 and
  1280, light and dark. Inactive method steps stay at full opacity with an
  `--ink-2` title and a 1px blur, so the stage cue does not fail contrast.
- Chromium at 1440: stage probe reads 0 → 1 → 2 with the pinned pane at top 0;
  the stack probe reads tops 88/216/344; the masthead progress rule scales with
  scroll; the commit toggle changes the caption and the card/wire weight; the CTA
  lands on `/signin?mode=create&next=%2F`; the mobile Index opens and closes; no
  console errors; no horizontal overflow at 375/768/1280/1920.
- Reduced motion: the method track is 1437 tall (not pinned), the pane is
  `position: static`, all steps are visible; frames show the final states.
- Frames: `{375,768,1280,1920}-{light,dark}.png`, plus
  `reduced-motion-light.png`, `index-375.png` and the motion set:
  `motion-hero`, `motion-stage0/1/2`, `motion-commit-stack`,
  `motion-compiler`, `motion-mobile-method`, `motion-reduced-method`.

## Limits

- The old WebGL scroll storyline is not rebuilt; the ink field, the plate and the
  scroll director carry the motion instead.
- Screenshots are Chromium at DPR 1 and the ink field needs a pointer, so its
  live state is only partly in the stills.
- Not checked: Safari/Firefox, the 1024 width, Lighthouse/LCP, legal pages and
  the SEO pass (both blocked on the domain).
