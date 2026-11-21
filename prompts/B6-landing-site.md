# B6 — Landing site (apps/site)

Read AGENTS.md, docs/03 section 4.1 and 5, design/SKILL.md, refs 07, 08, 10 (glass-card idea only), 11, 12, 13, plus 05; design/ILLUSTRATION-SYSTEM.md (spot use only); design/logo.
Research first (web): study 8 strong product landing pages (Linear, Vercel, Stripe, Raycast, Excalidraw, tldraw, Figma, Arc) and write `docs/LANDING-RESEARCH.md`: 10 bullets on what to beat, not copy.
Goal: a landing page that does not look like a template: type-led, PixelField hero, real canvas fragments, numbered hairline columns, ink bento section, a real "try it" demo.
Tasks: build per docs/03 4.1 with GSAP + SplitText + ScrollTrigger and Lenis (scope in docs/02); PixelField per section 5 with static fallback; fragments as real components; Try-it demo (lightweight, no Excalidraw); pricing read from `config/pricing.ts`; FAQ; footer; legal pages from docs/05 drafts; SEO (meta, OG image from hero, JSON-LD, sitemap, robots); waitlist form optional (email + consent text) wired to a Convex mutation with rate limit.
Acceptance: Lighthouse mobile >= 95 perf, 100 a11y/best-practices/SEO; LCP < 2.5 s; CLS 0; reduced-motion and touch fallbacks verified; screenshots 375/768/1280/1920 light/dark beside refs in `docs/evidence/B6/`; Excalidraw absent from the bundle (analyzer report).
Think beyond the list: find 3 details a competitor would not bother building (for example the cursor leaving a dashed trail in the hero, the footer drawing itself) and implement them with restraint. Delete anything that is decoration without meaning.
