# B6 — landing site (first pass)

`apps/site`: Astro 5 + React integration (React is used only for the server-rendered logo; no hydration bundle is referenced by the page). Plain TypeScript for PixelField, the Try-it diagram and motion.

## Built

- `src/pages/index.astro`: hero with PixelField and five real fragments, four numbered hairline columns with the dashed→solid timeline, ink bento (4 tiles), Try-it diagram (drag, propose, accept, reset), pricing read from `config/pricing.ts`, FAQ accordion, dashed CTA frame, ink footer.
- `src/scripts/pixel-field.ts`: grid cells ink within a radius, tiny 0/1 digits, 900 ms decay, 60 fps cap, pauses offscreen, static dashed→solid mask under reduced motion.
- `src/scripts/try-it.ts`: pointer drag, SVG connectors, scripted proposal that becomes solid on accept. No network, no Excalidraw.
- `src/scripts/motion.ts`: GSAP + ScrollTrigger reveals (transform only) and Lenis; disabled entirely under `prefers-reduced-motion`.
- Theme follows the system preference, with a `?theme=` override used by the evidence script.
- `src/layouts/Base.astro`: mobile menu sheet, a native `<dialog>` with Product, How it works, Pricing, FAQ, Start sketching and Sign in; opens from a 44px button, closes on Escape, backdrop click or any link (`menu-375-light.png`).

## Checks run

- `astro check`: 0 errors, 0 warnings.
- `astro build`: passes; page JS 52 kB gzip, CSS inlined where small. Excalidraw is absent (different workspace package).
- axe via `scripts/a11y.mjs`: 0 violations at 375 and 1280, light and dark.
- Token check: no colour or px literal outside `packages/tokens`.
- Screenshots: `home-{375,768,1280,1920}-{light,dark}.png` (full page, after scrolling so reveal states are settled).

## Not done yet

- Legal pages (Privacy, Terms, Refunds) — drafts in `docs/05` still need writing and a lawyer's review.
- SEO beyond title/description/OG basics: canonical, sitemap, robots, JSON-LD, OG image. Blocked on the domain decision.
- Lighthouse run and the 95/100/100/100 target have not been measured.
- Try-it was exercised in Chromium: Propose a queue creates a dashed block,
  Accept commits it, dragging the database block moves it, Reset clears the
  proposal and restores the original position. No console errors. The Reset
  handler restored `db` to 58% while the initial markup used 54%; fixed to 54%.
- Prices and credit costs in `config/pricing.ts` are TODO_OWNER placeholders; the page labels them provisional.
- `APP_URL` is `/app` (TODO_OWNER) until the app origin exists, so every CTA currently points at a route that will 404.
