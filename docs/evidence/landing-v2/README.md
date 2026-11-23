# Landing rewrite (drafting sheet)

Goal: the old landing read as a generic AI-styled page (floating pill nav, bento
tiles, orbiting fragments, a pixel field behind a hero). It is now one drafting
sheet: fixed corner frame, scroll hairline, masthead on a rule, numbered sections.

## What is on the page

- Masthead: wordmark, `002 Method · 003 Compiler · 004 Commit · 005 Price ·
  006 Questions`, `Sign in`, `Start sketching`. Under 40rem: full-bleed `Index`
  sheet (numbered rows, both account actions, close, `aria-expanded`).
- `001` hero: three-line H1 across the sheet, note + actions + fact list, and a
  live DOM plate (committed / proposed blocks, wires, `calls` / `feeds`, two
  presence tags, spearhead cursors). Ink grid behind it only reacts to a pointer.
- `002` method: a figure that changes state with the scroll-pinned list — dashed,
  solid, selected, document (Export).
- `003` compiler: a rotated page plate with a compiled `AGENTS.md` document.
- `004` commit: sandbox on the dotted grid; two scripts propose a queue or an auth
  service, Accept turns dashed into solid, writes the compiled line, removes the
  wire; Reset restores it. No network.
- `005` price: ledger table (caption above the header), every value from
  `config/pricing.ts`.
- `006` questions: numbered `<details>`.
- Closing dashed plate, then a title-block footer (index cells, legal cells,
  revision `001`, real year).
- All CTAs go to the app: `Sign in` → `?next=%2F`, `Start sketching` →
  `?mode=create&next=%2F`, `Buy` → `?next=%2Fcredits`.

## Checks

- `pnpm --filter @sketchroom/site build`, `pnpm --filter @sketchroom/site
  typecheck`, `pnpm check:tokens`, workspace `pnpm lint` and `pnpm test`.
- axe via `node scripts/a11y.mjs http://127.0.0.1:4322/`: 0 serious/critical
  violations at 375 and 1280, light and dark. Reaching zero required moving
  small label text from `--ink-3` to `--ink-2` and replacing opacity fades with
  transform-only reveals (axe read mid-reveal elements as low contrast).
- Frames: `home-{375,768,1280,1920}-{light,dark}.png`; inspected
  `view-*.png` at 1280/375 (hero, method, compiler, commit, price, questions,
  footer, mobile index, reduced motion).
- Browser probes: demo goes dashed → committed (`queue · committed`, status text,
  Accept removed), nav hrefs carry the app origin, mobile index opens with 5
  links and its close button, reduced motion resolves in Export with H1 and plate
  at `opacity: 1`.

## Limits

- Screenshots are Chromium at DPR 1; the plate tilt is pointer-driven and cannot
  appear in a still.
- The ink grid was not captured (it needs a real pointer over the hero).
- Not checked: Safari/Firefox, 1024 width, and a slow-network pass.
