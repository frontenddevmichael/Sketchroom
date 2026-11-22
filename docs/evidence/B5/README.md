# B5 evidence — product UI shell

Screens are built against `docs/03-UI-SPEC.md` §4.3–4.8 and run on truthful empty
state: there is no backend, so every number is real (zero) and every action that
needs a server is visibly inert rather than faked.

## Routes

| Route | Screen | Spec |
| --- | --- | --- |
| `/` | Dashboard: shell, stats, usage, rooms empty state, templates | 4.4 |
| `/shared`, `/archive` | Empty collections | 4.4 |
| `/credits` | Balance, packs from `config/pricing.ts`, ledger empty | 4.6 |
| `/settings` | Profile, security, appearance, AI, data + delete dialog | 4.7 |
| `/signin` | Centred card, tabs, providers, email form | 4.2 |
| `/room/:roomId` | Room chrome, canvas, share dialog | 4.5 |
| unknown | 404 | 4.10 |

## Screenshots

`dashboard-{375,1280}-{light,dark}.png`, `signin-…`, `credits-…`, `settings-…`,
`notfound-…`, `room-…` at 1280.

## Checks

- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm check:tokens`: pass.
- axe: 0 serious/critical on `/`, `/signin`, `/credits`, `/settings`, `/404`
  (both themes, 375 + 1280).
- Reduced motion: all new UI uses the shared token transitions only; no new
  animation, so the existing `prefers-reduced-motion` reset covers it.

## Not built yet (blocked on backend / keys)

- Real rooms, membership, presence, invites, history and comments (B1/B2).
- Sign-in, email codes, sessions, exports and deletion execute on the server.
- Paystack checkout and credit grants need keys and verified webhooks.
- Typed-block authoring and the AI collaborator (B3/B4).
- Mobile navigation sheet; the sidebar collapses to a wrapping top bar instead.
- Legal pages and SEO on the landing site (needs domain + contact details).
