# Landing storyline (WebGL sheet)

Task: replace the previous draft-sheet landing with a storyline that reads like a
canvas itself, light mode first, and stop the site being a stack of sections.

## What it is

- One sticky stage: a `webgl` canvas draws the paper ruling, a pointer ink bloom,
  three presence arcs that open with scroll, a scroll-linked wash and fixed grain.
  All colours are read from `--paper` / `--ink`, so dark is the same drawing
  inverted. No 3D library: about a page of GLSL in `scripts/story.ts`.
- One SVG figure carries the story in five `data-stage` states: empty sheet → plan
  drawn (screen, api, database + wires) → dashed queue with the collaborator cursor
  and `proposed` tag → committed queue in solid ink with a check, plus payments →
  compiled `AGENTS.md` / `tasks.md` rules replacing the plan.
- Chapters 001-006 scroll over the stage: opening (H1, lead, CTA, facts), Sketch,
  Propose, Commit, Compile, closing plate. Then Price (ledger table), Questions
  (`<details>`), title-block footer.
- Masthead: numbered index `002-008`, mobile full-bleed `Index` sheet.

## Checks

- `pnpm --filter @sketchroom/site build`, `pnpm --filter @sketchroom/site
  typecheck`, `pnpm check:tokens`, workspace `pnpm lint`, `pnpm test`.
- axe (`node scripts/a11y.mjs`): 0 serious/critical at 375 and 1280, light and dark.
- Frames: `story-{0..4}-1280.png`, `story-{0,2}-{768,1920}.png`,
  `story-{0,1,3}-375.png`, `story-3-1280-dark.png`, `price-1280.png`,
  `questions-1280.png`.
- Probes: WebGL context created, canvas 1280x836 at DPR 1, five chapters, no
  console errors; at each chapter the figure reports stage 1/2/3/4 and the expected
  layer opacity; reduced motion draws a static frame and skips the reveals.

## Limits

- Mobile: figure labels render at roughly 6-7px inside the 76%-width SVG. The
  drawing is decorative there but it is legible only as shapes; a mobile-specific
  simplified figure is still open (logged in `docs/NEXT.md`).
- Screenshots are Chromium at DPR 1. The pointer bloom and the moving arcs are
  pointer/time dependent, so a still shows one frame.
- Not checked: Safari/Firefox WebGL, 1024 width, and a slow-network pass.
- `scroll` events do not fire in a suspended/background tab, so the stage only
  animates in a foreground tab; that is expected browser behaviour, but it made one
  preview tab look frozen during development.
