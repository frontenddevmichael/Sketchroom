# Backend audit

Status: B1 core implemented and tested against `convex-test`. Not deployed; the
target deployment still holds the old schema (see `docs/NEXT.md`).

## Authorization matrix

`requireUser` runs first in every function. `requireRoomRole` resolves the role
server-side from `rooms.ownerId` and `roomMembers`; the client never sends a role
or user id for its own access. Queries for non-members return `null` or `[]` and
never reveal whether a room exists.

| Function | Signed out | Non-member | Viewer | Editor | Owner |
| --- | --- | --- | --- | --- | --- |
| `profiles.me`, `profiles.ensure` | rejected | own only | own only | own only | own only |
| `profiles.ensure` (profile creation) | rejected | own only | own only | own only | own only |
| `rooms.list` | rejected | own memberships only | own memberships only | own memberships only | own memberships only |
| `rooms.get` | rejected | `null` | room | room | room |
| `rooms.create` | rejected | allowed (rate-limited 10/min) | allowed | allowed | allowed |
| `rooms.rename` | rejected | `NOT_FOUND` | `FORBIDDEN` | `FORBIDDEN` | allowed |
| `rooms.setAiEnabled` | rejected | `NOT_FOUND` | `FORBIDDEN` | `FORBIDDEN` | allowed |
| `rooms.archive` | rejected | `NOT_FOUND` | `FORBIDDEN` | `FORBIDDEN` | allowed |
| `rooms.remove` (cascade) | rejected | `NOT_FOUND` | `FORBIDDEN` | `FORBIDDEN` | allowed |
| `members.list` | rejected | `[]` | members | members | members |
| `members.setRole` | rejected | `NOT_FOUND` | `FORBIDDEN` | `FORBIDDEN` | allowed (not the owner's own role) |
| `members.remove` | rejected | `NOT_FOUND` | `FORBIDDEN` | `FORBIDDEN` | allowed (not the owner) |
| `invites.create` | rejected | `NOT_FOUND` | `FORBIDDEN` | `FORBIDDEN` | allowed (20/hour) |
| `invites.list` | rejected | `[]` | `[]` | `[]` | invites, no token hashes |
| `invites.accept` | rejected | token holder becomes member | n/a | n/a | n/a |
| `invites.revoke` | rejected | `NOT_FOUND` | `FORBIDDEN` | `FORBIDDEN` | allowed |
| `credits.balance`, `credits.ledger` | rejected | own only | own only | own only | own only |
| `settings.updateProfile`, `settings.setHideAi` | rejected | own only | own only | own only | own only |
| `settings.exportData` | rejected | own data only | own data only | own data only | own data only |
| `settings.deleteAccount` | rejected | own account only | own account only | own account only | own account only (3/hour) |
| `elements.load`, `elements.since` | rejected | `[]` / empty page | room elements | room elements | room elements |
| `elements.push` | rejected | `NOT_FOUND` | `FORBIDDEN` | allowed (rate-limited; 200 per call, 128 KB per element, 5,000 per room) | allowed |

Internal functions are not callable from a client: `credits.reserve`,
`credits.refund`, `credits.grantPurchase`, `credits.grantMonthly`,
`maintenance.purgeTombstones`, `maintenance.purgeErrorLogs`,
`maintenance.grantAllMonthly`.

## Integrity rules

- Credits: append-only `creditLedger`; balance and ledger row are written in
  one mutation; every write carries an idempotency key and repeats are no-ops;
  refunds require the original reservation; balances cannot go negative.
- Invites: 32-byte random token, shown once, stored as SHA-256; 7-day expiry;
  single use.
- Elements: per-element last-writer-wins (higher version, then lower
  versionNonce), tombstones kept for the purge cron, unknown element types,
  oversized elements and oversized batches rejected, and non-members get an
  empty page instead of an existence oracle.
- Deletion: room deletion cascades elements, snapshots (including storage
  objects), proposals, comments, invites and members; account deletion cascades
  owned rooms and the user's own rows.
- Rate limits fail closed (`throws: true`) for room creation, invites and
  account deletion.

## Validator audit

`node scripts/audit-convex.mjs` reports 32 exported functions and confirms every
one declares `args` validators. It exits non-zero if a function is missing them.
