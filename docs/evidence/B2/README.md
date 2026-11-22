# B2 Part 1 — canvas spike

Route: `/spike` (`apps/app/src/spike/`). Spike only: no sync, no backend, no AI.

## What is proven

| # | Claim | Result | Evidence |
|---|---|---|---|
| a | Excalidraw 0.18 runs on React 19 + Vite 7 | Pass. Peer deps accept React 19; dev and production builds render two canvases (static + interactive). | `spike-1280-light.png`, `spike-1280-dark.png` |
| b | New elements default to roughness 0 and our typeface | Pass. `currentItemRoughness: 0`, panel reads roughness `0` from the loaded scene; canvas text uses the engine's sans family, self-hosted as Geist. | panel row "New element roughness 0" |
| c | Default chrome hidden, our dock + zoom column + one glass panel | Pass. Engine toolbar, footer, top-right, menu, help and back-to-content hidden in `spike.module.css`; our chrome renders over the canvas. Dock hidden below 48rem, panel becomes a bottom sheet. | all four widths × both themes |
| d | `customData` round-trips | Pass. Typed `SrData` on every block reads back identical after `convertToExcalidrawElements`; panel row "customData round-trip pass". | panel row |
| e | `collaborators` Map renders cursors, colours overridable to grey | **Pass with our own layer.** The engine renders cursors from a `Map<SocketId, Collaborator>` but ignores `collaborator.color`: it derives a saturated hue from the socket id (`getClientColor` in `clients.ts`), so its cursors cannot be grey (evidence: `spike-collaborator-limit.png`). Presence now renders through `apps/app/src/room/presence/CursorLayer.tsx`: arrow + name tag + arcs, monochrome, differing by grey step and arrow style (solid/outlined/hatched/dotted) as docs/04 section 9 asks. | `spike-1280-light.png`, `spike-1280-dark.png` |
| f | `excalidraw-assets` self-hosted, zero third-party requests, CSP clean | Pass after a shim. `createUrls` always appends its esm.sh fallback; under `font-src 'self'` every fallback fetch was blocked and glyph-range requests leaked the room's character set to a CDN. `src/excalidraw-assets.ts` rewrites those sources to `/excalidraw-assets/`. Production run: 0 third-party requests, 0 console errors. | `node scripts/canvas-check.mjs` |
| g | Canvas chunk not loaded on `/` or dashboard | Pass. `/` → `/dev/kit` loads one script (entry, 124 kB gzip). `/spike` adds the engine chunk (373 kB gzip) plus small chunks. | network log |
| h | `reconcileElements` and `captureUpdate` exported | Pass. Both exported from the package root; `CaptureUpdateAction.NEVER` used for reads, `IMMEDIATELY` for our own inserts. | panel rows |

## Part 2a: sync core (no backend yet)

Convex is not available in this session, so the client half is built against an injected transport and tested with a fake one:

- `apps/app/src/room/sync/merge.ts` — LWW per docs/01: higher `version` wins, lower `versionNonce` wins on a tie, equal version + nonce means no change, so both sides converge without a write. Echoes and stale records are skipped by the version map.
- `apps/app/src/room/sync/sync-core.ts` — debounce 150 ms, at most 200 elements per push, batches looped inside one flush, status Saved/Saving/Offline, unsent elements buffered and retried by `flush`/`resume`, live stream resumed from `lastSeen - 2000`, remote winners handed to `applyRemote` so the caller can pass `captureUpdate: NEVER`.
- 17 unit tests cover tie-break, out-of-order delivery, echo skip, debounce, batching, offline buffer and resume overlap.
- Still to do once B1 exists: `elements.load/push/since` Convex functions, `useRoomSync` wiring to `onChange` + `updateScene`, subscriptions, presence transport, two-context convergence test.

## Measurements

- Entry bundle: `index-*.js`, 124 kB gzip. Loaded on `/dev/kit`; no canvas code.
- Canvas chunk: `percentages-*.js`, 1.15 MB raw / 373 kB gzip, plus `subset-shared` (742 kB gzip, lazily fetched only for export) and small chunks.
- Self-hosted engine assets: 15 MB in `apps/app/public/excalidraw-assets/` (fonts, 13 MB of it the CJK fallback; locales and data). Static, hashed, cacheable; not in the JS bundle.

## Gate: comparison with refs 04 and 06

Rules extracted and applied: paper-toned canvas with a dot grid; blocks are rounded hairline rectangles, never filled; dashed stroke + ghost weight means proposed; connector labels sit on the line with a paper background knockout; one floating glass dock bottom-centre with the active tool as a filled black tile; vertical glass zoom column on the right; exactly one glass spec panel; monochrome throughout, no hue.

What still differs from the refs: block labels are engine-drawn top-left text rather than our own name + type + responsibility layout (that is B3 typed-block work); presence is a chrome pill, not live cursors (see decision below); no minimap or avatar stack.

## Known issues

- **Cursor colour is not overridable** — see (e). Options: (1) draw remote cursors ourselves on a layer above the canvas from presence data (matches the design system, recommended); (2) accept engine hues (breaks monochrome); (3) vendor/patch the engine (rejected).
- Font sources need the shim in `src/excalidraw-assets.ts`; remove it only if the engine stops appending its CDN fallback.
- Dev only: React logs `setState on a component that is not yet mounted` from Excalidraw under StrictMode. Absent in the production preview.
- Canvas at 375 px is pannable only; the dock and zoom column are intentionally hidden there.

## Reproduce

```
pnpm --filter @sketchroom/app build
pnpm --filter @sketchroom/app preview --port 4173
node scripts/canvas-check.mjs http://127.0.0.1:4173/spike
node scripts/a11y.mjs http://127.0.0.1:4173/spike
node scripts/screenshots.mjs http://127.0.0.1:4173/spike B2 375,768,1280,1920 spike
```

axe: 0 violations at 375 and 1280, both themes. Reduced motion: the spike uses only short colour transitions; no engine animation is enabled.
