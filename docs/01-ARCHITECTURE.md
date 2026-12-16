# Architecture (Convex backend, Excalidraw canvas)

Verified facts are marked (V). Items marked (SPIKE) must be proven in code before building on them.

## 1. Stack summary
React 19 + Vite + TypeScript strict (apps/app); Convex (database, functions, http, crons, file storage); Convex Auth; Convex components: rate-limiter (installed); crons, resend, workpool (official, listed on convex.dev/components) still to add. Presence is our own table, see section 5 (V); Excalidraw 0.18 npm component, MIT (V); Paystack for payments; AI provider behind an interface (default Gemini via OpenAI-compatible endpoint, swappable). See `02-STACK-AND-LIBRARIES.md`.

## 2. Data model (Convex tables)
All tables use Convex validators. `ts` = ms epoch number.
- `profiles` {userId, name, email?, avatarUrl?, createdAt, hideAi: boolean, onboardedAt?} idx by_user
- `rooms` {ownerId, name, createdAt, updatedAt, archivedAt?, thumbnailStorageId?, aiEnabled: boolean} idx by_owner
- `roomMembers` {roomId, userId, role: "owner"|"editor"|"viewer", addedAt} idx by_room, by_user, by_room_user
- `roomPresence` {roomId, userId, clientId, name, x, y, state: "active"|"idle", seenAt} idx by_room, by_room_member_tab [roomId, userId, clientId], by_seen. One row per open tab. Disposable: a five-minute cron deletes rows a minute without a heartbeat.
- `invites` {roomId, email?, tokenHash, role, expiresAt, createdBy, usedAt?} idx by_room, by_tokenHash
- `elements` {roomId, elementId, version, versionNonce, isDeleted, data (object: the Excalidraw element), updatedAt, proposalId?} idx by_room_element [roomId, elementId], by_room_updated [roomId, updatedAt], by_proposal
- `snapshots` {roomId, createdBy, kind: "auto"|"manual"|"pre-restore", name?, storageId, elementCount, createdAt}
- `proposals` {roomId, createdBy, action: "build"|"review"|"prompt", prompt?, status: "pending"|"ready"|"failed"|"accepted"|"partial"|"rejected", creditsReserved, creditsCharged, model, createdAt, elementIds: string[]}
- `comments` {roomId, authorId, parentId?, elementId?, x?, y?, body, resolvedAt?, createdAt}
- `creditBalances` {userId, balance, updatedAt} idx by_user
- `creditLedger` {userId, delta, kind: "grant"|"purchase"|"reserve"|"refund"|"adjust", ref, reason, idempotencyKey, createdAt} idx by_user, by_key (unique by convention: check-then-insert in one mutation)
- `payments` {userId, provider: "paystack", reference, packId, amount, currency, status: "pending"|"success"|"failed", createdAt, verifiedAt?} idx by_reference, by_user
- `webhookEvents` {provider, eventKey, receivedAt, processedAt?} idx by_key
- `aiRuns` {userId, roomId, action, model, inputTokens?, outputTokens?, latencyMs?, status, createdAt} (no content stored)
- `errorLogs` {scope, message, createdAt} (no user content; retention cron)
Convex document limit is 1 MB: cap each element's serialized size at 128 KB; simplify freehand point arrays before push.

## 3. Permissions
| Action | owner | editor | viewer |
|---|---|---|---|
| Read room, elements, spec | yes | yes | yes |
| Push elements, create blocks | yes | yes | no |
| Comment | yes | yes | yes |
| Accept/reject proposals | yes | yes | yes (mobile requirement; owner may restrict later) |
| Run AI actions | yes | yes | no |
| Invite, change roles, archive/delete | yes | no | no |
Helper `requireRoomRole(ctx, roomId, minRole)` is called first in every room function. Queries for non-members return null/empty, never throw details.

## 4. Realtime sync (SPIKE: prove with two browsers before B3)
Principle: per-element rows, last-writer-wins by Excalidraw's own rule (higher `version` wins; on equal version the lower `versionNonce` wins). No shared counters (avoid write contention).
- Client keeps a map elementId to version. On Excalidraw `onChange` (V), debounce 150 ms, collect elements whose version changed, call `elements.push({roomId, elements})`. Max 200 elements per call.
- `elements.push` mutation: authz editor+, rate limit (token bucket per user), validate shape (type allowlist, size caps, customData size cap), upsert with LWW, set `updatedAt = Date.now()`.
- Load: paginated `elements.load` (by_room_updated) for initial scene. Live: `elements.since({roomId, since})` subscribed with `since = lastSeenUpdatedAt - 2000` (overlap window); client dedupes by version. Skip own echoes via version map.
- Dashboard thumbnails: `elements.previews({roomIds})` returns bounded block/connector geometry only (32 rooms × 160 elements per call, member-only, `data` validated defensively because it is `v.any()`). It never returns full element payloads; it is a reactive query, so a card's preview updates when that room's geometry changes, without joining the canvas sync stream.
- Apply remote: `excalidrawAPI.updateScene({ elements, captureUpdate: NEVER })` so remote changes do not enter local undo (the 0.18 API uses `captureUpdate`; V that `commitToHistory` was replaced). Confirm the exported enum name and whether `reconcileElements` is exported; if not, implement LWW yourself.
- Deletions are tombstones (`isDeleted: true`), purged by a cron after 30 days.
- Undo/redo is per-user local (Excalidraw history). Document this limitation in the UI help.
- Soft cap 5,000 elements per room; show a notice near the cap.
- Images/files are disabled in v1 (removes file sync).

## 5. Presence and cursors
One `roomPresence` row per open tab per room: `{roomId, userId, clientId, name, x, y, state: "active"|"idle", seenAt}`, where `clientId` is a random id this page load makes once. Presence is per tab, not per account, so two tabs or two devices signed in as the same person see each other, each drawn under its own name. `presence.heartbeat` (viewer+, rate-limited per tab) upserts the caller's own row every 2.5 s, including from a background tab, which is still in the room; it never takes a name, role or user id from the client. `presence.list` is a live query returning every row whose `seenAt` is within 15 s except the caller's own tab, so a move on one machine re-renders the other tabs without polling. `presence.leave` deletes that tab's row when the canvas unmounts. A closed tab skips React cleanup, so its row leaves the list after the 15 s TTL and a five-minute cron deletes it.

This replaces the `@convex-dev/presence` component from the earlier plan: raw rows plus live queries give the same behaviour, keep cursor positions server-side for authz, and add no dependency. Cursors render through our own `CursorLayer` (docs/04 section 9) rather than the engine's `collaborators` prop, because the engine colours them from a hashed hue and we need monochrome weight variation. Measured cost with 5 members, one heartbeat write every 2.5 s each: 2 writes per second per room; revisit if a room exceeds ~20 people.

## 6. Typed blocks (data in Excalidraw `customData`, V)
`customData.sr = { v: 1, kind: "block"|"connector"|"note"|"frame", type?: "service"|"database"|"screen"|"api"|"queue"|"external", name, responsibility?, notes?, status: "committed"|"proposed", proposalId?, rel?: "calls"|"reads"|"writes"|"emits"|"depends" }`. Proposed items are drawn with `strokeStyle: "dashed"` and no fill; committing sets status to committed, strokeStyle solid, bumps version. Zod schema for `sr` lives in `packages/spec` and is used by the client, `elements.push` validation and the compiler. Connectors are Excalidraw arrows with start/end bindings plus `rel`.

## 7. Spec compiler (`packages/spec`, pure TS)
`compile(elements) -> { components[], connections[], screens[], requirements[], tasks[], warnings[] }`; `toMarkdown(spec)` and `toFiles(spec)` (agent instruction file, per-component files, task list). Only committed items count; proposed items appear flagged. Deterministic, no AI, no network. Golden-file tests with fixture rooms. Warnings: orphan block, block without name, connector with unknown end, duplicate names.

## 8. AI pipeline (Convex action)
`ai.run({roomId, action, prompt?, selectionIds?})`:
1. authz editor+; `hideAi`/room.aiEnabled check; rate limit (6/min/user).
2. `credits.reserve` mutation (checks balance, writes ledger `reserve`, idempotency key `ai:{runId}`); insufficient balance throws a typed error and nothing is sent.
3. Internal query builds a size-capped, selection-scoped view of committed structure (never raw freehand).
4. Provider call with a system prompt kept server-side. Canvas text is untrusted data: delimited, never treated as instructions. Structured output (JSON schema) validated with zod; reject and refund on invalid output; one repair attempt max.
5. Internal mutation writes proposed elements (dashed, `proposalId`), capped (e.g. 40 elements per proposal).
6. Settle: fixed price from `config/pricing.ts`; failure paths call `credits.refund` (idempotent). Record `aiRuns` (metadata only).
Global kill switch: `AI_ENABLED` env and a daily spend cap check before step 2. Actions: `build` (prompt to proposals), `prompt` (spec structure to build prompt for a target agent: claude-code|cursor|opencode|generic, returns text), `review` (structure to findings list). One AI request at a time per room (queue visible to users).

## 9. Credits ledger
Append-only `creditLedger`; `creditBalances` updated in the SAME mutation. Every write has an idempotency key; repeating it is a no-op. Kinds: grant, purchase, reserve, refund, adjust. Monthly cron `grantMonthly` tops users up to the floor (key `grant:{userId}:{yyyy-mm}`). Tests: double reserve, concurrent reserves near zero balance, refund twice, purchase replay.

## 10. Paystack flow (V: HMAC-SHA512 over the RAW body in `x-paystack-signature`; verify via API before fulfilling; dedupe on event+reference)
1. `billing.startCheckout({packId})` action: authz; look up pack price server-side (kobo); create `payments` row `pending` with reference `sr_<uuid>`; POST Paystack `/transaction/initialize` with email, amount, reference, callback URL, metadata {userId, packId}; return `authorization_url`.
2. Return page polls payment status by query. It never grants credits.
3. `http.ts` POST `/paystack/webhook`: read raw text body; compute HMAC-SHA512 with the secret key (Web Crypto), constant-time compare to the header; reject on mismatch BEFORE parsing; dedupe by `eventKey = event + ":" + reference`; respond 200 fast; schedule `billing.fulfill`.
4. `billing.fulfill` action: GET `/transaction/verify/:reference`; require status success, amount and currency equal to the `payments` row; then mutation `credits.grantPurchase` with key `paystack:{reference}` (idempotent); mark payment success.
Tests: bad signature, replayed event, wrong amount, unknown reference, webhook before return, return before webhook, test-mode end to end. Chargebacks/disputes: log and alert for manual review (P2 automation).

## 11. Auth
Convex Auth with GitHub and Google OAuth plus email code via Resend (default; if a blocker appears, the official Better Auth component is the fallback). Session handling and redirects follow the Convex Auth docs read at build time. Profile row created on first sign-in.

`ctx.auth.getUserIdentity()` carries only the claims written into the session token, so `convex/auth.ts` sets `jwt.customClaims` to copy the auth user's `name` (or its email when no name was typed) and `email` into every token. Without those claims `requireUser` has no name to show and every cursor and member row reads "Member". A profile that still holds that placeholder, or has no email, is repaired on the next sign-in; a name the person set in settings is never overwritten.

## 12. Rate limits (`@convex-dev/rate-limiter`, V)
elements.push (token bucket per user), ai.run (6/min), invites (20/hour), auth-adjacent endpoints, comments (30/min), snapshot create (10/hour). Fails closed.

## 13. Security checklist
Validators on every function; authz helper first; no client-trusted money/roles; CSP (no `unsafe-inline` for scripts; self-host fonts and Excalidraw assets (V: 0.18 needs its `excalidraw-assets` folder served)); sanitize rendered Markdown; invites use random tokens stored hashed with expiry; secrets in Convex env only; dependency audit; no content in logs; AI output validated and size-capped; account deletion cascades.

## 14. Observability
Sentry (no content), structured server logs with ids only, `aiRuns` for cost tracking, daily cost query, alert thresholds documented.

## 15. Testing
Vitest + `convex-test` for backend (authz matrix, ledger, LWW merge, validators); spec compiler golden tests; Playwright with two browser contexts for sync and presence; axe; visual snapshots per screen/theme/breakpoint; Paystack webhook simulator script computing real signatures.

## 16. Local dev
`pnpm i`, `npx convex dev` (cloud dev deployment; check whether the CLI offers a local backend and prefer it if so), `pnpm dev`. Seed script creates demo users, rooms from templates. `.env.example` lists every variable. Git: local repo only.

## 17. Environment variables
CONVEX_DEPLOYMENT, SITE_URL, AUTH_* (GitHub, Google), RESEND_API_KEY, AI_PROVIDER_KEY, AI_MODEL, AI_ENABLED, AI_DAILY_CAP, PAYSTACK_SECRET_KEY, PAYSTACK_PUBLIC_KEY, SENTRY_DSN.
