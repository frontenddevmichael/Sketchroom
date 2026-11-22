# Landing research: what to beat

Working notes for B6. Sources: Evil Martians' study of 100 dev-tool landing pages (July 2025) and Hayai's measured teardown of Linear (June 2026), plus the design refs in `design/refs/07,08,10,11,12,13`. Not a copy list: each bullet names the trap and what we hold ourselves to instead.

1. **Centred hero + product shot is the default.** Evil Martians found most developer-tool heroes are centred headline then screenshot. We keep the left-aligned, type-led hero in docs/03 4.1 because the refs are editorial, and because a canvas fragment cluster says "live tool" better than a static shot.
2. **Copy bloat is measurable.** Linear's persuasion layer is 216 words across a 10,781-pixel desktop page, with an 8-word H1. Our H1 is 9 words; every section intro is one sentence. If a line can be cut without losing a claim, it is cut.
3. **Screenshots do the arguing.** Linear's five feature mockups are live DOM, zero video, zero layout shift. Our hero fragments and Try-it diagram are real components with fixed geometry, not images, so nothing shifts when they load.
4. **Motion is reveal, not spectacle.** Both sources note restrained scroll reveals; Vercel's motion explains the product. We animate only transform (never opacity on the LCP H1), one float loop for fragments, and disable everything under `prefers-reduced-motion`.
5. **One ask above the fold.** Linear has two signup links on the entire page. We have one primary action per section and no secondary account ask; the Try-it demo needs no sign-up.
6. **Proof before social proof.** Logo walls and testimonials are skipped: we have no customers yet, and inventing them would break the honesty rule. The Try-it demo is the proof.
7. **Category claim, not feature list.** Stripe and Linear claim a category in one sentence. Ours is "A live planning canvas", with the drafting metaphor in the sub-line instead of adjectives.
8. **Dark rhythm is a composition tool, not a theme toggle.** refs/08 and /13 alternate ink sections to reset attention. We use exactly one ink bento band plus the footer, with a hairline to keep the band legible in dark theme where page and band share a ground.
9. **Numbers need provenance.** Every dev-tool page quotes usage counts; we show none, and pricing is read from `config/pricing.ts` (currently TODO_OWNER, labelled provisional).
10. **Performance is part of the design.** Linear reports CLS 0 and live-DOM mockups. Budget: H1 is the LCP element, no webfont blocking, no Excalidraw in the site bundle, and the canvas engine stays in `apps/app`.
