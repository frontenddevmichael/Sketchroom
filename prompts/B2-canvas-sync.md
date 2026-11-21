# B2 — Canvas spike, then realtime sync

Read AGENTS.md, docs/04, docs/01 sections 4, 5, 6; design/SKILL.md; refs 04, 05, 06.
Goal: prove Excalidraw can carry the product, then build sync and presence.

## Part 1: SPIKE (half a day, gate). Create `apps/app/src/spike/`
Prove and report each, with screenshots: (a) Excalidraw 0.18 runs on React 19 and Vite; (b) new elements default to roughness 0 and our fonts; (c) default UI hidden and our own dock, zoom column and one glass panel rendered over the canvas; (d) `customData` round-trips; (e) `collaborators` Map renders cursors; we can override their colours to the grey ramp; (f) `excalidraw-assets` self-hosted, zero third-party requests, CSP clean; (g) bundle size and lazy loading: the canvas chunk is not loaded on `/` or the dashboard; (h) whether `reconcileElements` and the `captureUpdate` enum are exported (else we implement LWW ourselves).
GATE: put the spike screenshot next to refs 04/06. If the canvas cannot be made to look like our design language or any item fails, STOP and report options. Do not proceed to Part 2.

## Part 2: Sync
1. `elements.push`, `elements.load` (paginated), `elements.since` per docs/01 section 4, with validators, size caps, rate limits, LWW tie-break.
2. Client hook `useRoomSync(roomId)`: debounce 150 ms, version map, overlap window and dedupe, echo skip, apply with `captureUpdate: NEVER`, save-status state (Saved/Saving/Offline), local buffering while offline then flush.
3. Presence with `@convex-dev/presence` plus throttled pointer updates; avatars and cursors; follow mode.
4. Room shell: the real room route with chrome from docs/04 layout (dock, zoom column, top bars) at structure level; viewer role is read-only.
5. Tombstone purge cron; snapshot create/restore backend (P1 UI later).
6. Tests: LWW merge unit tests (equal versions, nonce tie-break, out-of-order delivery); convex-test for push authz/caps; Playwright two-context test: A draws, B sees within 1 s; both edit different elements and converge; both edit the same element and converge identically; B goes offline, edits, reconnects and merges; viewer cannot write.
7. Load check script: 5 simulated clients, 2 minutes, report function-call volume and p95 propagation latency; adjust throttles.
Acceptance: all tests green; spike and load reports in `docs/evidence/B2/`; CSP clean.
Think beyond the list: what breaks with 2,000 elements? with a flaky mobile connection? with a user pasting 500 elements? Test and handle.
