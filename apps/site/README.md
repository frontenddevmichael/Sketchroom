# @sketchroom/site

The public marketing site: static Astro, no client framework, no Excalidraw.
The product lives in `apps/app`; this bundle only links to it.

```sh
pnpm --filter @sketchroom/site dev        # http://127.0.0.1:4321
pnpm --filter @sketchroom/site build      # static output in apps/site/dist
pnpm --filter @sketchroom/site typecheck  # astro check
```

App links come from `PUBLIC_APP_ORIGIN` (default `http://localhost:5173`):

```sh
PUBLIC_APP_ORIGIN=https://app.example.com pnpm --filter @sketchroom/site build
```

Design rules live in `design/SKILL.md`; tokens in `packages/tokens/tokens.css`.
All CSS is in `src/styles` (no scoped styles), so `pnpm check:tokens` covers it.
Evidence and its rerun script: `docs/evidence/landing-2026-12/` and
`scripts/landing-evidence.mjs`.
