# Next

State of the build after the first session. Nothing here is a claim of completeness.

## Landing at the public root

- The marketing sheet is back, inside the product app: `apps/app/src/landing`
  renders at `/` for a visitor without a session, and `/` still renders the
  dashboard for a signed-in member (`routes/Home.tsx`). This replaces the deleted
  `apps/site`; there is still no separate site package.
- The page follows docs/03 4.1: sticky masthead with a page-progress rule,
  numbered index, three line H1, `PixelField` ink behind the hero, a real block
  plate with a working `Commit proposal` control and pointer tilt, a pinned
  three-stage method whose SVG figure moves sketch → propose → commit, one
  inverted compiler band with a line-by-line code reveal, stacking commit-weight
  cards, the price ledger from `config/pricing.ts`, numbered questions, a
  stretching dashed closing rule and a title-block footer.
- Motion is one scroll director (`useLandingMotion`, one rAF loop, CSS vars and
  data attributes) with blur/translate reveals, parallax, the pinned method, the
  card stack and a slow state tape. No animation library, no scroll hijacking;
  reduced motion keeps only final states. Evidence in
  `docs/evidence/landing/`.
- Known gaps: legal pages and SEO (canonical, sitemap, robots, JSON-LD) still
  need the domain; prices remain provisional; the WebGL storyline from the old
  site is not rebuilt — the ink field and the static plate replace it.

## Canvas properties, custom cursor and the companion

- The landing (`apps/site`) is deleted by owner decision. There is no marketing
  surface in this repo any more; every route is product.
- One cursor on the canvas: `CanvasCursor` draws a Figma-style arrow with a
  `YOU` tag, positioned straight from the pointer event, and the native cursor
  is hidden on the canvas. Text fields keep their caret and hide the arrow.
- The pointer trail is a toolbar mode (`Spline` tile), off by default.
- Every selection now has a right rail (`Inspector`): content fields, sticky
  paper colours, fill/stroke/custom hex, radius, border weight, text size,
  weight and alignment, connector relation, reset and delete. Block and note
  presentation lives in `sr.style` as fluid numbers (radius, border, text size,
  weight, opacity 20-100%, shadow on/off); the compiler ignores it. Controls are
  range sliders with a typed number field, a switch and hex inputs. Cards carry
  their edge as a box shadow, and the border default is 0.
  Engine shapes get paint, stroke width and opacity in the same rail.
- Spec moved behind a header button and opens beside the rail, not on top of it.
- Sticky notes are paper: tinted fill, shadow, turned corner, and their engine
  label ink follows the fill's luminance.
- `/signin` follows the owner's reference: ink stage on the left, account panel
  on the right. The stage is the `grokbot-web` avatar (vendored, not a
  look-alike): gaze follows the pointer, head turns slightly (0.12 rad max, so both eyes stay
  visible), eyes close while the
  password field has focus, `writing`/`listening` while typing, `curious` on the
  submit hover, `working` while pending, `confused` on failure, blink on submit
  and a spin when clicked. Evidence: `docs/evidence/canvas-properties/`.
- Known gaps: the rail is desktop-only (`max-width: 60rem` hides it); engine
  shapes have no radius control; the `/spike` scratch route still exists beside
  the real room route.

## Auth entry and the spearhead pointer

- Landing CTAs now enter the product through auth: `Sign in` → `?next=%2F`,
  `Start sketching` → `?mode=create&next=%2F`, `Buy credits` → `?next=%2Fcredits`.
  The app reads `mode`/`next`, rejects off-site `next` values, and the shell's
  Sign in link carries the current path. Origin comes from `PUBLIC_APP_ORIGIN`
  (dev fallback `http://localhost:5173`), so the old `/app` 404 is gone locally.
- `/signin` rebuilt as a two-pane sheet: canvas board on the left, account panel
  (mode switch, provider rows, email code, continue-without-account) on the right.
  See `docs/evidence/auth-entry/`.
- Auth is wired with Convex Auth `0.0.98` and its Password provider (email +
  password, no third-party keys): auth tables and `auth.config.ts` are pushed,
  `ConvexAuthProvider` wraps the app, `RequireAuth` guards product routes, and
  sign-up → `profiles.ensure` → `next` was verified in the browser. GitHub/Google
  rows stay disabled as `Awaiting key` until their client ids and
  `RESEND_API_KEY` exist.
- Your room pointer is the native arrow again: the drawn duplicate (`CanvasPointer`)
  sat beside the real cursor and drifted from the hot spot, so it is deleted rather
  than tuned. Other people still get the spearhead in `CursorLayer`.
- New on the canvas: a fading ink trail under the pointer (`PointerTrail`, 460ms,
  off for touch and reduced motion), and per-element custom colour in Canvas style
  (blocks/notes store it in `sr.paint`, shapes use engine paint). Card text flips to
  the light or dark paint token from the fill's luminance. The compiled spec stays
  colour-free; the owner accepted custom colour as the one exception to monochrome.

## Landing storyline

- The landing is a scroll-driven storyline now: a sticky WebGL sheet (raw GLSL,
  no 3D library) plus one SVG figure that moves through sketch → propose → commit
  → compile as chapters pass; price, FAQ and the title-block footer follow. The
  drafting-sheet version and its scripts are deleted. See
  `docs/evidence/landing-story/`.
- Open risk: the figure is fixed-size SVG; on a phone the labels inside it render
  around 6-7px. It is labelled for screen readers, but the small type is a real
  limitation, not a finished state.
- All landing conversion paths still enter `/signin` with the app origin from
  `PUBLIC_APP_ORIGIN`.

## Convex deployment (replaced)

- The app now points at `dev:quick-cricket-301` (project `sketchroom-fe257`,
  dashboard `dashboard.convex.dev/t/michael-omale/sketchroom-fe257`). The schema
  pushed cleanly: 15 tables, all indexes, and both rate-limiter components.
- The previous deployment (`dev:reminiscent-roadrunner-692`) is untouched; its
  data and old schema were not deleted.
- Environment copied from the old deployment: `JWKS`, `JWT_PRIVATE_KEY`,
  `SITE_URL`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`. Those are the session
  signing keys and model settings; the old deployment held **no provider client
  IDs**, so GitHub/Google sign-in still needs `AUTH_GITHUB_ID`/`SECRET` (or the
  chosen provider) and email needs a Resend key before Convex Auth can be
  enabled.
- `.env.local` (git-ignored) follows the new deployment.
- The app now has the Convex client and an auth session; `VITE_CONVEX_URL` lives
  in `apps/app/.env.local`, and the app CSP allows the deployment origin.

## Canvas controls pass

- Shadow cards, connection marks, shapes, sticky notes, connect-by-arrow and a
  Canvas style sheet (ink-step paint, widths, relation). See
  `docs/evidence/canvas-tools/README.md`.
- Open owner decision: paint is monochrome by rule. Arbitrary user colours need
  the monochrome rule lifted deliberately (token layer, contrast, spec) rather
  than slipped into a swatch.
- Still missing: lasso or same-type selection, connector edit/delete on canvas,
  per-shape snap toggles, and the mobile bottom sheet.

## Canvas language pass

- Blocks, connectors, selection and room chrome were rebuilt to the spec; see
  `docs/evidence/canvas-audit/README.md`. Cards are a DOM layer under the engine
  canvas, one transparent-fill engine element per block, ring arrowheads and pill
  labels on connectors, ink selection.
- Remaining on the canvas: connector drawing on canvas, connector edit/delete,
  whole-changeset undo, canvas PNG/SVG export (must render the DOM cards), and the
  mobile inspector/spec split.

## Done and verified

- Workspace, strict TypeScript, ESLint, Vitest, lefthook, `pnpm verify`, token lint.
- `packages/tokens`: token set, reset, light/dark/ink themes, reduced motion and transparency.
- `packages/ui`: rebuilt primitives with CSS Modules and Radix; custom icons; logo mark from the locked artwork with a test against `design/logo/mark.svg`.
- `packages/spec`: schema, compiler, Markdown and multi-file export, fixtures and golden tests.
- `apps/app`: shell and `/dev/kit`.

## Not built yet

| Prompt | What is missing | Blocker |
| --- | --- | --- |
| B1 | Convex Auth providers and email codes, client session wiring | Code and tests are done (schema, helpers, rooms, members, invites, credits, settings, crons, 16 tests). Deploy is blocked: the supplied deployment still carries the old app's schema and data, and schema validation stops the push. Auth needs GitHub/Google client IDs and a Resend key. |
| B2 | Client realtime wiring, presence transport, two-context convergence, snapshots | Client half is wired: `createElementTransport`, the sync core seeded from the route's load, a live `elements.since` window and `roomPresence` heartbeats. Two tabs converge (verified). Snapshots and the offline queue UI are still missing. |
| B3 | Block palette, connectors, commit, Spec panel UI, templates | Depends on B2. Compiler half is done. |
| B4 | AI collaborator, credits UI, Paystack | Needs owner credit costs and pack prices (`config/pricing.ts` is owner-set) plus Paystack test keys. |
| B5 | History, comments, invite-accept, emails, real member lists | Screens for auth, dashboard, credits, settings, share, 404 are built; server-backed actions need B1. |
| B6 | Landing legal pages, SEO metadata, mobile menu, Lighthouse | Home page and pixel field are built; the rest needs the domain and contact details. |
| B7 | Hardening, 20-client load test, axe everywhere, cross-browser | Depends on all of the above. |

## Owner decisions still open

Credit costs and pack prices, currency, free-tier limits, analytics, AI data-use wording, domain and sender address. See `docs/06-GAPS-AND-DECISIONS.md`.

## Known shortcuts in this session

- No Playwright config or browser install: the registry is transferring at ~16 KiB/s, so a browser download is not realistic here. Visual evidence is captured from the local browser preview instead.
- `apps/site` was removed on owner request; B6 landing work is closed.
- `CONNECTOR_UNCOMMITTED` warning is unreachable while `srSchema` requires `rel` on connectors; either drop the warning or relax the schema when connectors can be drawn untyped in B3.

## B2 Part 1 spike (canvas gate)

- Cursor colour is not overridable: Excalidraw derives a saturated hue from the socket id and ignores `collaborator.color`. Resolved by drawing cursors ourselves in `apps/app/src/room/presence/CursorLayer.tsx`; the engine's own cursors stay off. See `docs/evidence/B2/README.md`.
- Sync core (`apps/app/src/room/sync/`) is wired: `apps/app/src/room/sync/convex-elements.ts` is the transport over `elements.load/push/since`, `apps/app/src/routes/Room.tsx` loads every page before the canvas mounts, and `Spike` seeds the version map with it, pushes local changes at 150 ms, applies remote records with `captureUpdate: NEVER`, and walks a live `since` window. Presence is `roomPresence` rows via `useRoomPresence` (heartbeat 2.5 s, idle after 45 s, leave on unmount).
- Auth fix found while wiring this: Convex Auth's `subject` is `userId|sessionId`, so storing it made every sign-in a new person and no room survived a reload. `requireUser` now keeps the user part only; `backend.test.ts` covers two sessions of one account.
- `apps/app/src/excalidraw-assets.ts` rewrites the engine's CDN font fallbacks to `/excalidraw-assets/`; keep it while the engine appends that fallback.
- Self-hosted engine assets are 15 MB (13 MB is the CJK fallback font). If that is unacceptable, trim the CJK family and accept tofu for CJK text.
- The `/spike` route is scaffolding; delete it when the real room route lands in Part 2.
- Part 2 is blocked on B1 (Convex deployment, OAuth, Resend). B4 is blocked on owner-set pricing.

## B3 typed blocks (first pass)

- Dock palette inserts six block types into the scene with `customData.sr`, on an
  8px grid; blocks are committed and compile immediately.
- Inspector edits name and responsibility, deletes committed blocks, and
  accepts/rejects proposed blocks (stroke weight follows status).
- Spec panel redesigned (see `docs/evidence/spec-redesign/`): glyph section rail,
  a compile-state chip, a committed/draft ring with legend and a block-type strip
  in Overview, glyph-tiled component rows and connector cards. Markdown export,
  the multi-file pack, expand, and the Screens and Tasks tabs are present;
  PNG/SVG export is still missing and nothing in the sheet is editable in place.
- Follow-up (see `docs/evidence/B3b/`): typed connectors from the inspector,
  requirement note create/edit, single-step undo for accept, reject, delete and
  connect, and bound arrows deleted with their block.
- Not built: drawing a connector on the canvas, connector editing/deletion,
  whole-changeset undo, persistence. The room still opens the template scene on
  reload. On mobile the inspector overlaps the spec sheet.

## Room persistence and real presence

- `/room/:id` loads `rooms.get` and every page of `elements.load` before the
  canvas mounts, so Excalidraw opens with the stored scene. Local changes reach
  `elements.push` through the sync core (150 ms debounce, 200 per call); remote
  rows arrive from a live `elements.since` window and are applied with
  `captureUpdate: NEVER`, so another member's edit never enters your undo.
- Every write this app performs itself now bumps the element version
  (`apps/app/src/spike/mutate.ts`): paint, style, relation, note text, deletes,
  connector conversion and undo restore. Without it LWW treated them as no-ops.
  Loose arrows converted to connectors are tombstoned rather than dropped, so
  other members lose the raw arrow too.
- Presence is real: `useRoomPresence` writes this member's pointer to
  `roomPresence` every 2.5 s, goes idle after 45 s, and deletes the row on
  unmount. Other members' cursors come from the live list. `Live · n` and the
  Share dialog's member list read from the same data.
- Dashboard lists real rooms and creates them by name; the template picker is
  removed until templates seed element sets (`data/templates.ts` deleted).
- Evidence: `docs/evidence/room-sync/` (8 room states + dashboard) and
  `scripts/room-sync-evidence.mjs`, which creates a room, adds two blocks,
  reloads (no duplicate), receives the second block live in a second tab, and
  reads the presence row back from the backend. Result: 2 blocks, 1 card per
  block after reload, live tab received the write, presence row active at the
  pointer, no console errors.
- Known gaps: no snapshots yet, so history is per-user undo only; a viewer's
  edits are blocked server-side and the canvas opens read-only, but there is no
  "read only" marker in the header; cursors are labelled with the profile name,
  which is still `Member` because the password provider's JWT carries no name
  or email (fix is a custom JWT profile, then a backfill); rooms created before
  the identity fix are orphaned in the dev deployment.

## B5 product UI (first pass)

- Routes: `/` dashboard, `/shared`, `/archive`, `/credits`, `/settings`, `/signin`,
  `/room/:roomId`, 404. All run inside `apps/app/src/app/AppShell.tsx`.
- Empty state is truthful: 0 rooms, 0 credits, no ledger, no members. Nothing is
  seeded or invented. Actions that need a server are disabled or explain why.
- `/room/:roomId` reuses the spike chrome without its diagnostic rows, adds a
  back link and a Share dialog (members, roles, copy link). The canvas loads its
  elements from Convex and saves as you draw; a viewer opens it read-only.
- Dashboard lists real rooms and creates them by name (the template picker is
  gone until templates seed element sets).
- Settings appearance writes `sr-theme` in `localStorage`; Hide AI is local only.
- Credits page reads `config/pricing.ts`, so the provisional amounts are labelled
  "Prices provisional" and checkout stays disabled until Paystack exists.

## B6 landing (first pass)

- Landing home page exists in `apps/site`. The mobile menu sheet landed and the Try-it drag/propose/accept/reset path was verified in Chromium. Legal pages, SEO (canonical, sitemap, robots, JSON-LD, OG image) and a Lighthouse run are still missing, all blocked on the domain/contact details or a measurement pass.
- `config/pricing.ts` is TODO_OWNER. The landing labels prices provisional; they must not go live before the owner signs them off.
- `APP_URL` is `/app` until the app origin exists, so CTAs currently point at a 404.
- Try-it was not click-test-driven; verify drag/propose/accept/reset before calling the page done.

## Footer (port)

- The scene is a working port on the quay line: water and dock wall in front,
  a ship at the berth, container stacks on the quay, a portal crane over the
  ship and a jib crane in the yard. Containers are drawn as blocks.
- The story is the commit: the portal crane lifts a dashed container off the
  ship, travels, sets it down, and the box turns solid on the stack. The dashed
  slot returns on the deck (reopened) and the loop restarts. The second crane
  idles.
- One clock: `--T` (16s, `LOOP_SECONDS` in `port.data.ts`). The trolley, hoist,
  cable, container fades and the caption beats read it. Retime them together or
  the caption lies.
- Geometry is scene coordinates in `Port.tsx` / `Port.module.css` (the tokens
  check skips `landing/Footer/` for this reason); every colour is a token.
- Full bleed: the drawing fills the width and crops from the right so the ship
  and the working crane always show. The footer's closing ground sits on the
  near quay (dock tone plus dot grid), so the port, the links and the ask read
  as one place, not a picture above a link list.
- The scene is a full place: trees on the far quay, drifting gulls, a bobbing
  buoy, pilings in the water, a mast flag on the ship. The story band
  (`Fig. 003 · What the quay is for`) states the goal in three sentences.
- The scene pauses when the footer is off screen (IntersectionObserver).
- `Revision` is the real commit the bundle was built from (`__BUILD_REV__`
  injected in `apps/app/vite.config.ts`, `dev` outside a checkout). Caption
  beats name the actor: "Copilot proposes", "The crane lifts", "You commit",
  "Reopened". The beats are hidden below 48rem; the `srOnly` paragraph tells
  the whole story there.
- Reduced motion holds the committed frame: crane docked at the yard, box on
  the stack, no sweeps, caption on "You commit".
- Open: the footer links to `/privacy` and `/terms`, and neither route exists in
  `apps/app` yet; both land on NotFound. Do not ship the links before the pages.
- Open: mode=create on `/signin` is not honoured yet; the footer CTA opens the
  plain sign-in form.
