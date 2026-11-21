# B1 — Backend core (Convex)

Read AGENTS.md, docs/00, docs/01 sections 2, 3, 9, 11, 12, 13, 15; Convex guidelines. If `../Sketchroom-old` exists, read its `convex/` and tests only to learn edge cases (auth checks, rate limits, quota handling); do not copy code.
Goal: the whole non-canvas backend with tests first.

Tasks
1. Schema per docs/01 section 2 (validators, indexes). Auth (GitHub, Google, email code via Resend component). Profile creation on first sign-in.
2. `requireUser`, `requireRoomRole`; rooms CRUD (create from template stub, rename, archive, delete with cascade), members, invites (hashed random tokens, expiry, accept), role changes.
3. Rate limiter component wired for every user-triggered function listed in docs/01 section 12.
4. Credits: `reserve`, `refund`, `grantPurchase`, `grantMonthly` (cron), balance query, ledger query; append-only with idempotency keys; typed errors (INSUFFICIENT_CREDITS).
5. Settings backend: profile update, hideAi, data export (JSON), account deletion cascade.
6. Cron jobs: tombstone purge (stub until B2), log retention, monthly grant.
7. Tests with `convex-test`: authz matrix for every function (non-member, viewer, editor, owner, signed-out), invite lifecycle, ledger (double reserve, concurrent near-zero reserves, refund twice, grant replay), deletion cascade, rate limits.
Acceptance: all tests green with counts reported; an authz table (function x role) generated into `docs/PROD-AUDIT.md`; no function lacks auth/validators (script that lists exported functions without `args` validators must output nothing).
Stop and ask: any schema decision that cannot be changed additively later.
