# Landing at the public root

Task: build the marketing sheet for visitors, inside the product app, in the
black-and-white drafting language. A visitor sees it at `/`; a session still gets
the dashboard there.

## What is on the page

- Sticky masthead on a hairline: wordmark, numbered index (002-006), `Sign in`,
  black pill `Start sketching`. Under 72rem the nav becomes an `Index` sheet with
  numbered rows, both account actions, close and `aria-expanded`.
- 001 hero: three-line H1, lead, actions, fact line, a live block plate (typed
  cards, ring terminals, labelled wires, a dashed queue and two cursors) and a
  `Commit proposal` control that commits the queue and updates an `aria-live`
  line. `PixelField` inks cells under the pointer behind the copy.
- 002 method: three hairline columns with solid, dashed and filled marks.
- 003 compiler: the one inverted band; copy left, `AGENTS.md` sheet right.
- 004 commit: dashed, solid and ink cards plus the role line.
- 005 price: ledger from `config/pricing.ts`, provisional footnote, Paystack,
  the free grant. `Buy` enters `/signin?next=%2Fcredits`.
- 006 questions: five numbered `<details>`.
- Closing plate with both actions, then the title-block footer and the real year.
- `Start sketching` enters `/signin?mode=create&next=%2F`.

## Checks

- `pnpm typecheck`, `pnpm lint` (0 errors), `pnpm test` (75), `pnpm check:tokens`.
- axe (`node scripts/a11y.mjs http://127.0.0.1:5180/`): 0 violations at 375 and
  1280, light and dark. Contrast fixes: eyebrow numbers use `--ink-2`; the code
  sheet wraps instead of scrolling.
- Chromium: commit toggle changes the caption and the card/wire weight; the CTA
  lands on `/signin?mode=create&next=%2F`; the mobile Index opens (6 links) and
  closes; no console errors; no horizontal overflow at 375/768/1280/1920.
- Frames: `{375,768,1280,1920}-{light,dark}.png`, plus
  `reduced-motion-light.png` and `index-375.png`.

## Limits

- The old WebGL scroll storyline is not rebuilt; the ink field and the static
  plate carry the motion instead.
- Screenshots are Chromium at DPR 1 and the ink field needs a pointer, so its
  live state is not in the stills.
- Not checked: Safari/Firefox, the 1024 width, Lighthouse/LCP, legal pages and
  the SEO pass (both blocked on the domain).
