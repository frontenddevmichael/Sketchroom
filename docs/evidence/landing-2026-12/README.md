# Landing evidence (2026-12 rebuild)

Captured from `apps/site` (Astro dev server, `http://127.0.0.1:4321`) with
`node scripts/landing-evidence.mjs`.

## Result

- 10 runs: 375/768/1280/1920 × light/dark, open menu at 375, reduced motion at 1280.
- axe-core 4.11.0: **0 violations**.
- Horizontal overflow: **0** (document width equals viewport at every size).
- Console errors: **0**.
- Lenis: active in every run except reduced motion (never initialised there);
  stopped while the mobile menu dialog is open.

`report.json` has the per-run detail. Re-running overwrites these files.

## Files

- `full-<width>-<theme>.png`: full page at each breakpoint and theme.
- `demo-proposed.png`, `demo-committed.png`: the specimen window before and
  after accepting the dashed proposal.
- `state-committed.png`: the line-weight band mid-scroll (`--p` ≈ 0.55).
- `closing-committed.png`: the closing frame after its dashed border commits.
- `menu-open-375.png`: the mobile menu dialog.
- `reduced-motion-1280.png`: the band under `prefers-reduced-motion` (static,
  fully committed, no sticky scroll).

## Rerun

```sh
pnpm --filter @sketchroom/site dev   # in another terminal
node scripts/landing-evidence.mjs
```

Requires Chromium (`CHROME_PATH`, default `/usr/bin/chromium`) and the root
dev dependencies (`playwright-core`, `axe-core`). `SITE_URL` overrides the
base URL.
