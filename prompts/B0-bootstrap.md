# B0 — Bootstrap, tokens, UI kit

Read AGENTS.md, docs/02, design/SKILL.md, design/tokens.css, docs/03 sections 1-3.
Goal: an empty but production-shaped monorepo with the design system foundation. No product features.

Tasks
1. pnpm workspace per AGENTS.md layout; TypeScript strict; ESLint, Prettier, knip, vitest, Playwright, lefthook (typecheck + lint + test pre-commit); `pnpm verify` runs everything; `.env.example`; `docs/DEPENDENCIES.md`.
2. `packages/tokens`: `tokens.css` from design/, self-hosted Geist and Geist Mono, base reset, light/dark/ink-section themes, reduced-motion and reduced-transparency handling.
3. `packages/ui`: build every component in docs/03 section 2 that is not room-specific, as rebuilt-from-scratch components with CSS Modules and Radix primitives. Icons: Lucide per docs/03 section 3 plus the 5 custom icons drawn as SVG. `Logo` from design/logo (verbatim paths) with a test that fails if the mark path differs from `design/logo/mark.svg`. `/dev/kit` route in apps/app showing every component, every state, light and dark.
4. Convex init (`npx convex dev`), install Convex Auth and the listed components, read the generated guidelines.
5. A minimal `apps/site` Astro skeleton importing tokens, and `apps/app` shell with routing placeholders.
Acceptance: `pnpm verify` green; `/dev/kit` screenshots (light/dark, 375 and 1280) beside refs 06 and 09 saved to `docs/evidence/B0/`; no hex/px/font literals outside tokens (add a lint/grep check); axe clean on `/dev/kit`; logo test passes.
Think beyond the list: what would make this kit feel designed rather than assembled? Fix it.
