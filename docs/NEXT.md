# Next

State of the build after the first session. Nothing here is a claim of completeness.

## Landing rework: one live canvas, Lenis, intentional responsive, single-origin entry (2026-12-18)

- **Entry/routing:** production landing at `/` and app under `/app/` (Vite
  `base`, Router `basename`, `vercel.json` rewrites); root `pnpm build` emits
  assembled `dist/` and `pnpm dev` runs Astro 4321 + Vite 5173. Site links are
  root-relative; dev-only absolute fallback remains; hardcoded freebuff URL is
  gone. Signed-out `/app/` redirects to same-origin `/` (or `VITE_SITE_URL`).
- **Hero/demo merge:** deleted `LiveCanvas.astro` + `live.css`; `Hero.astro`
  embeds the real `/app/embed.html` iframe in `#canvas`. Footer controls drive
  the proposal over `postMessage` (Dismiss/Accept suggestion/Reset);
  click-to-interact shield, touch persistence, outside tap/Escape release, and
  `(hover: none)` hint. `buildPhoneFixture` in `embed/fixture.ts` gives the
  embed a readable vertical composition below 640px iframe width (left bypass
  connector); desktop composition stays horizontal. `narrow` is fixed on
  mount (`useState`) so resize does not reseed mid-session.
- **Smooth scroll/nav:** `lenis` 1.3.31 initialised only when motion is allowed,
  torn down if preference flips, paused while the jump-to panel is open.
  Anchors use `lenis.scrollTo` + CSS `scroll-padding-top`; targets land 96px
  down. Mobile nav panel is an absolute popover with no layout shift;
  `scrollbar-gutter: stable` prevents width jumps.
- **Responsive/a11y:** 320–1920 width sweep has 0 horizontal overflow; all
  interactive targets ≥44px (nav, skip link, footer controls); focus ring 2px
  ink/2px offset; `<main id="main" tabindex="-1">`; statement pinned scrub
  starts on section entry; features/FAQ/footer use compact mobile compositions.
- **Verified locally:** `pnpm verify` passes (tokens clean, typecheck 0 errors,
  lint 0 errors / 4 pre-existing script warnings, 113 tests); `pnpm build`
  succeeds. Production preview on `127.0.0.1:4400` (Vercel rewrite emulation):
  landing `/` loads same-origin `/app/embed.html`, CTA → `/app/signin?mode=create&next=%2F`
  renders `Create an account` with all `/app/auth/*.webp` loaded, `/about`
  renders, guarded `/app/room/*` falls to `/app/signin?next=...`, `/app/` lands
  back on `/`, zero 4xx/console errors. Dist HTML/JS has no freebuff or
  localhost:4321 fallback strings.
- **Evidence:** `docs/evidence/landing-rework/` (375/768/1280/1920 section
  shots, `report.json`, `prod-report.json`, `prod-landing.png`,
  `prod-signin.png`): 0 axe violations on landing + live embed, 0 overflow,
  0 <44px targets, 0 console errors; menu pause/no-shift, anchor 96px,
  proposal accept/reset/dismiss, touch hint/active, reduced-motion static;
  `docs/evidence/hero-rebuild/` (refreshed hero shots, `report.json`; pixel
  compare 141/879,228 differing after 1px element-screenshot rounding, max
  delta 78). Rerun `node scripts/landing-evidence.mjs` and
  `node scripts/hero-evidence.mjs` with `pnpm dev` running.
- **Open/risks:** landing remains light-only (no dark landing theme); the
  production check uses local rewrite emulation, not a live Vercel project;
  dev embed still logs no errors in the final runs.

## Hero rebuilt again: copy over the real canvas peeking from the bottom (2026-12-17, superseded by landing rework above)

- Owner-directed replacement of the ink field and mock fragments/card: the
  hero is now the Sphere composition (eyebrow, two-line Geist 400 headline,
  lede + CTAs right) with the **product's real canvas** at the bottom.
  `Hero.astro` embeds `APP.embed` (`apps/app/embed.html`) in an iframe at
  native viewport size (`760px` tall) inside a square, hairline window of
  `400px` (`300px` below 64rem) clipped at the section's bottom edge — no
  scaling, no redraw, no matrix/field, no fragments, wires, cursor or status
  card. `hero-field.ts`, `hero-proposal.ts` and its tests are deleted; tokens
  for them are gone.
- Working: `scripts/hero.ts` shields the iframe until clicked; clicking hands
  pointer events to the canvas and focuses it, leaving the window posts
  `release` and drops activation. Verified: click focuses `.excalidraw`, a
  drag pans the canvas, leaving releases.
- Pixel check vs actual canvas: standalone embed rendered at the exact iframe
  viewport (`1182×760`) vs the hero's visible canvas region gives 157/470,436
  differing pixels (0.03%, max delta 79), all on glyph edges (subpixel text
  antialiasing inside the iframe vs top-level); geometry identical.
  Evidence in `docs/evidence/hero-rebuild/` (`hero-{375,768,1280,1920}.png`,
  `hero-1280-canvas.png`, `embed-1182x760-top.png`), re-captured by
  `node scripts/hero-evidence.mjs`.
- Gates: axe 0 violations on `.hero` and inside the canvas iframe at all four
  widths; 0 horizontal overflow; `pnpm verify` passes (tokens clean,
  typecheck 0 errors, lint 0 errors / 4 pre-existing warnings, 113 tests).
- Open: the embed app logs one pre-existing dev-only console error
  (`setState` on unmounted `_App`, StrictMode) — also present standalone;
  also the pre-existing landing WIP items below.

## Hero rebuilt to the Sphere composition — superseded (2026-12-17)

- First pass (ink field + mock fragments + interactive proposal card) was
  scrapped the same day by owner direction for the real-canvas hero above.
  Kept from it: paper ground, eyebrow rule + "Live canvas", Geist 400
  headline, right-column lede/CTAs, and the `nav.css` token fixes and
  `.live { overflow-x: clip }`.

## Landing site: `apps/site` rebuilt from the refs (2026-12)

- Owner-directed, from six refs (hero/nav, overall feel, how it works,
  features, SaaS showcase, footer). Static Astro 7, no hydration, no
  Excalidraw: one page with a floating pill masthead, centred hero + masked
  pixel ink field, a real specimen window with an Accept/Reject proposal
  (pure state machine, 4 tests), the scroll-scrubbed dashed→solid band,
  how-it-works cards, a 3×3 bento, the compiler plate, credits, FAQ, a
  committing closing frame and the footer sheet.
- The compiler plate is not a mock: `@sketchroom/spec` compiles a sample
  scene at build time; excerpt, Copy and Download use that output, and the
  proposed block is shown as do-not-build. Credits come from
  `config/pricing.ts` with the provisional chip while the flag is on.
- Motion: IntersectionObserver reveals, hero parallax (fine pointers),
  View Transition theme swap, Lenis smooth scrolling on the site (paused
  while the mobile menu dialog is open), the scroll-driven band, staggered
  spec lines. Reduced motion gets native scrolling and static final states;
  the band becomes non-sticky.
- Evidence: `docs/evidence/landing-2026-12/` at 375/768/1280/1920 light + dark plus
  demo proposed/committed, state committed, closing committed, open menu and
  reduced motion. 10 axe runs: 0 violations, 0 horizontal overflow, 0 console
  errors. `node scripts/landing-evidence.mjs` re-captures it.
- Open: `PUBLIC_APP_ORIGIN` defaults to `http://localhost:5173` and
  `vercel.json` still builds only `apps/app`, so the site's deployment origin
  and whether it shares a domain with the app are undecided. The signed-out
  app root now forwards to the site when `VITE_SITE_URL` is set (dev default
  `http://localhost:4321`), otherwise to `/signin`; production needs that
  origin decided. Pricing remains owner-set/provisional. Privacy and Terms
  pages are not built, so the footer does not link to them yet.

## Canvas previews: real room thumbnails, templates rebuilt, near-black dark (2026-12)

- Owner-directed. Room cards no longer draw a generic dashed-to-solid mark:
  they render the room's own geometry (typed blocks, orthogonal connectors,
  ring terminals; dashed = proposed, solid = committed) fitted to the card
  as live vector. Source is a new bounded query, `elements.previews`
  (members only, 32 rooms / 160 elements per call, `data` validated
  defensively), so no screenshot storage and no Excalidraw in the
  dashboard bundle. 4 backend tests cover geometry, line-weight state,
  tombstones, hostile data, access and the room cap.
- Templates use the same `CanvasPreview` renderer through
  `templateScene()`, so a starter preview is the layout it seeds, not an
  illustration. Tiles are an auto-fit 4-up grid (no horizontal scroll),
  the modal widens to 52rem, name field first, 2×2 cards with block /
  connector counts, pinned footer, contained 2:1 wells. Type words hide
  below a 20rem container; glyph + name carry the read at card scale.
- Dark tokens reworked on owner feedback: ground `#050506`, paper
  `#0A0A0C`, surface `#17171A`, tile `#222226`, new `--well` `#121216` for
  preview grounds. Elevation is read from fill, never a border.
- Fixed en route: `Dialog` body scrolls while header/footer stay pinned;
  `AvatarStack` no longer keys by name alone (duplicate member names threw
  a React key warning); modal meta line moved to `--ink-2` (axe contrast).
- Evidence: `docs/evidence/canvas-previews/` at 1280 and 375, light and
  dark; `scripts/preview-evidence.mjs` re-captures and re-runs axe on the
  authenticated screens.

## Miro-style home: greeting, start tiles, recents (2026-12)

- Owner-directed: the workspace now renders together like the Miro home —
  flush full-height sidebar (no card, no sheet), backgroundless top row
  (credits pill left; Export + New room right), a centered time-aware
  greeting, a "Start something new" panel whose template tiles open the
  templates modal preselected, and "Jump back to recents" (list/grid
  toggle; each row carries room + owner + last-edit). Stats live in
  sidebar badges + the credits pill only. Verified live in Chrome
  (tile preselect exercised); evidence re-captured, axe clean.
  Template cards rebuilt twice on owner feedback: final form is preview
  cards (labeled mini-diagrams on dot-grid, check chip on selection)
  sharing `TemplateThumb` with the dashboard tiles; recents rows gained
  their own Share button so list view needs no grid switch.
  Note: a long-running vite dev server can serve stale transforms for
  edited files (preselect appeared broken) — restart it after edits.

## Merged recent card; shorter equal sidebar (2026-12)

- Owner-directed: Recent rooms + Recent edits merged into one full-width
  card (each row carries the room and its last-edit time; two-per-row
  split on wide screens, one column narrow); the dark Continue card is
  removed. The sidebar height is now content-sized (capped by viewport)
  and identical in expanded/collapsed modes — only width animates.
  Verified live in Chrome (both sidebar states + mobile); evidence
  re-captured, axe clean.

## Shell v4: backgroundless nav, fixed-height sidebar, stats only in nav (2026-12)

- Owner-directed: no visible scrollbars anywhere; the sidebar has a fixed
  viewport height in both expanded and collapsed modes (width-only
  animation); the top nav is backgroundless with text-only greeting left
  and stat chips far right; the duplicate stat tiles are removed from the
  bento (stats live in the nav only). Verified live in Chrome (both
  sidebar states screenshotted full-height); evidence re-captured.

## Shell v3: bento sidebar + nav cards, no sheet (2026-12)

- Owner-directed: the Rooms-by-access ring card is removed; the floating
  sheet is gone — the **sidebar** (segmented Workspace/Account groups with
  chevron-collapsed bodies, count badges, whole-sidebar collapse to an
  icon rail, persisted in `sr-sidebar`) and the **top nav bar** are now
  the two bento cards on the grey ground. Verified live in Chrome
  (collapse toggle + segment chevron exercised); evidence re-captured.

## Dashboard complete rebuild: sheet shell + bento (2026-12)

- Owner-directed full redesign from the Skead ref, translated to
  monochrome ink-on-paper: the app shell is now one floating sheet
  (`--r-bento`) on a grey ground with an icon rail and an ink top-bar
  (greeting, live stat segment incl. credits balance, search pill).
  The dashboard is a 12-column bento: four mini stat tiles with corner
  arrow chips, tall Recent rooms, Rooms-by-access ring (real counts),
  Recent edits, and a dark Continue feature card. Room cards rebuilt
  (`--r-card` radius, corner arrow chip, member row, diagram hover).
  Verified live in Chrome + evidence re-captured; axe clean.

## Settings customizations + templates modal (2026-12)

- Settings gains real customization: avatar upload/remove
  (`settings.avatarUploadUrl` → Convex storage → `updateAvatar`, CSP
  `img-src` extended to `*.convex.cloud` after evidence caught blocked
  avatars) and a Motion preference (System/Reduced/Full; `sr-motion`,
  `resolveMotion` + tests, `:root[data-motion="reduced"]` zeroes duration
  tokens). No density/accent controls: the monochrome token system is locked.
- "New room" now opens a templates modal (Blank / Web app architecture /
  SaaS with billing / Mobile app + API). Starters seed committed typed
  blocks + bound connectors via the room's own `blockSkeleton` /
  `connectorSkeleton` builders, lazy-imported so Excalidraw stays out of
  the dashboard bundle. Proven end to end (`scripts/templates-evidence.mjs`):
  the SaaS room opens populated and editable; axe clean on modal + Settings.

## Dashboard de-clutter + premium stat tiles (2026-12)

- Owner-directed: the Credits-spent chart card and the Credits stat card
  are removed from the dashboard (balance remains in the sidebar card);
  Recent rooms is now full-width. Stat cards redesigned Apple-style:
  eyebrow label, squircle icon chip, large light numeral — the giant
  ghost-icon watermark is gone. Shared/Archive empty states are now
  borderless illustrated scenes (dashed-to-solid handoff; dashed-lid
  crate) on the dot-grid ground, no card shadow. Verified live in Chrome
  (DevTools browser walkthrough) and re-captured evidence; axe clean.

## One-screen workspace (2026-12)

- Owner direction after finding the dashboard empty vs the `dash.jpg` ref:
  `/` is now a single workspace screen in the ref's anatomy — sub-header,
  greeting with Export (own-data JSON) + New room, stat row, a two-card row
  (Credits spent chart restored in the chart slot, solid actual vs dashed
  projection; Recent rooms table with local filter), then Your rooms /
  Shared with me / Archive as anchored sections. Sidebar Workspace items
  anchor-scroll with scrollspy; `/shared` + `/archive` redirect to hashes;
  `Collection` screens deleted. Room cards restyled to the ref footer
  (member stack on the visual, black Share pill, Open, archive icon).
- Evidence re-captured (`docs/evidence/dashboard-rebuild/`, 41 frames +
  share loop); axe clean. Evidence-script fixes along the way: axe phase
  needs queries settled (a loading-disabled Export button read as a
  contrast failure) and runs in a fresh context (see previous entry).
- Browser walkthrough (real Chrome via DevTools) caught one defect: Shared
  and Archive sections were not rendered when empty, so their sidebar
  anchors scrolled nowhere. Both sections now always render with compact
  empty states.

## Workspace + settings refinements (2026-12)

- Owner-directed: the dashboard's "Credits spent" chart section is removed
  (balance stat stays); Settings is now a segmented rail + one vertical
  scroll (sticky rail, scrollspy, smooth-scroll jumps, horizontal pill rail
  on mobile) instead of tabs; the sidebar profile card moved under the
  credits-balance card. Evidence re-captured in
  `docs/evidence/dashboard-rebuild/`; axe clean. Note: the evidence
  script's axe phase now runs in a fresh context — a long capture session
  exhausts the first browser context (`ERR_INSUFFICIENT_RESOURCES`).

## Share dialog + invite accept (2026-12)

- Owner room cards/rows now carry a Share action (`app/ShareDialog.tsx`):
  create invite link (role select, optional email label, clipboard copy with
  a visible-link fallback), pending invites with revoke, member roles and
  two-step remove — wired to `invites.create/list/revoke`,
  `members.setRole/remove`. `/invite/:token` (`routes/InviteAccept.tsx`)
  renders room, inviter, role and expiry from a new public
  `invites.preview` query (token-as-capability; invalid/used/expired are
  plain states), sign-in/create return via `next`, join lands in the room.
  `profiles.me` now also returns `email` (Settings shows it read-only).
- Proven end to end in `scripts/share-evidence.mjs`: owner creates a link,
  a signed-out visitor sees the sheet, a brand-new account joins through it
  and the room appears in Shared. Frames in
  `docs/evidence/dashboard-rebuild/` (`share-*`, `invite-*`,
  `shared-after-join-*`); axe clean on dialog + accept states.
- Gotcha found: a long-running `vite dev` can serve a stale `App.tsx`
  transform after route edits (new route 404s). Use a fresh port after
  routing changes; the 5174 server from the auth session is affected.
- Still open: email delivery of invites (needs Resend), canvas thumbnails.

## Dashboard family rebuild: Rooms, Shared, Archive, Credits, Settings (2026-12)

- Owner rules applied beyond auth/landing (parallel work untouched): shadows
  over borders on rebuilt primitives (`Card`, `StatCard`, `Button`, `Input`,
  `Dialog`, `CreditMeter`, `IconTile` gained an ink `tone`), Apple-quiet
  layout splicing `dash.jpg` (grey sidebar, stat cards, chart + table,
  upgrade-style balance card) with `dash 2.jpg` (warm ground, light display
  headings, black icon tiles, grouped nav) into Sketchroom grammar: paper
  ground, dot-grid room visuals, dashed = proposed/empty, solid = committed.
  Colour from the refs (pink chart dots, coloured project dots) was dropped.
- Entrance: `.sr-rise` blur-fade + settle, staggered via `--rise-delay`;
  `prefers-reduced-motion` collapses to final states (verified frame).
- `convex/rooms.ts` gained a `stats` query (auth-checked; live rooms,
  distinct collaborators, proposals this month) with backend tests. The dev
  deployment was re-pushed (`convex dev --once`) so the function exists.
  The dashboard chart now derives from `credits.ledger`
  (reserve spend minus refunds, 7-day-average projection) instead of
  placeholder copy; Credits shows the real balance + ledger with running
  balances (latest 100); Settings wires profile name, Hide AI, JSON export
  and account deletion to `convex/settings.ts`. Shell search is real
  (`/?q=`, `/` focuses). Shared/Archive query `rooms.list` instead of
  permanent empty states; Archive restores (owner only).
- Evidence: `docs/evidence/dashboard-rebuild/` (all five screens
  375/768/1280/1920 × light/dark + reduced motion) via
  `scripts/dashboard-evidence.mjs`; axe WCAG 2.2 AA serious/critical = 0 on
  every route/theme/width checked (`--ink-3` small labels were raised to
  `--ink-2` to pass contrast).
- Known gaps: room-card Share action and canvas SVG thumbnails not built
  (cards use the dashed-to-solid diagram visual); ledger capped at the
  latest 100 entries for chart + table; Paystack `Buy` stays disabled until
  keys are wired; Settings Security has no backend (honest status rows);
  profile email is not exposed by `profiles.me`, so no email field is faked.
  Decision pending: `motion` (already sanctioned in 02-STACK) vs the current
  CSS entrance — CSS shipped now at zero dependency cost.

## Auth rebuild, MicroSlats ground, landing removed (2026-12)

- Landing deleted by owner decision: `apps/app/src/landing`, `AuthBot`, the old
  nav/workbench evidence and `@dicebear/*` are gone (the last landing WIP exists
  only in commit 19fc7c8). `/` redirects signed-out visitors to `/signin`
  (`routes/Home.tsx`); signed-in members still get the dashboard. There is no
  marketing surface until a new landing is commissioned.
- `/signin` rebuilt from scratch: a borderless opaque sheet (`--surface`,
  `min(60rem, 100%)`, `min(38rem, …)` tall) with large soft shadows floats over
  a full-viewport `MicroSlats` ground (React Bits, `ogl` 1.0.11, ported to
  strict TS in `routes/MicroSlats.tsx`): small monochrome square slats coloured
  from theme tokens, pointer stirring and click splashes, one static frame under
  reduced motion. Left pane (Inter; controls +8%, type reduced below tokens):
  filled inputs with box-shadow only (subtle idle → ink ring + lift on focus),
  placeholders, trailing password reveal, ink submit, borderless theme disc.
  Right pane: three owner-supplied abstract photographs
  (`public/auth/proposed.webp`, `committed.webp`, `presence.webp`) cycling every
  6s with blur-faded captions directly on the photograph over a subtle foot
  shade, segment meter and previous/next controls (no pause button, no glass
  card); pauses on hover and tab hide; reduced motion does not auto-play. On
  phones/tablets in portrait the photograph backs the whole sheet and the
  transparent form sits over a feathered surface wash on the image itself —
  no overlay card (desktop unchanged).
  The slat ground is near-invisible at rest (~6% ghost), revealed by a 2.2s
  initial stimulus and pointer disturbance. The
  photo pane is flush to the sheet's top/right/bottom edges;
  the old eyebrow/counter row is gone. Evidence:
  `docs/evidence/auth-rebuild/` (375/768/1280/1920, light + dark, create, error,
  slides, focus, reduced motion checked); axe clean in both themes.
- Tokens added: `--fs-auth`, `--fw-bold`, `--font-auth`, `--shadow-field`,
  `--shadow-field-active`; `Input` gained `variant="filled"` and a `trailing`
  slot. `ogl` and `@fontsource-variable/inter` are recorded in
  `docs/DEPENDENCIES.md`; the deleted landing helpers (`PixelField`,
  `DitherField`, `SheetPlate`) and section 5 of docs/03 are retired, and
  `docs/03-UI-SPEC.md` 4.1/4.2 describe the current state.
- Known gaps: `/privacy` and `/terms` routes still do not exist although the
  auth legal line names them; `/credits` is auth-gated; no landing to rebuild
  against yet.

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

## Footer (print pass)

- The footer is the sheet's last page, and it prints. One hairline press head
  crosses the black once; everything in its wake is revealed by a single
  `clip-path` on the wrapper: the giant wordmark, the compiled brief, the ask and
  the index. After the pass the footer is completely still. The trigger is one
  IntersectionObserver at 35 percent; it runs once per load.
- The wordmark is the real `Logo` component twice: a dashed outline (proposed)
  under the solid ink (committed). The outline is a non-scaling stroke so it
  stays a hairline at every width. Nothing is typeset or drawn by canvas.
- The compiled brief is the same excerpt the compiler section shows, grouped by
  its own `##` headings so the three columns read in order. It is `aria-hidden`
  decoration; the real document is above.
- Colophon: `Sheet 006 · Sign-off`, the real `REV` build sha, `© <year>`, and the
  line "drawn in ink, questioned in dashes, committed by a person".
- Widths: 788 / 690 / 727 / 823 at 375 / 768 / 1280 / 1920, no horizontal
  overflow; at 1920 the footer clears the masthead by 8px. The band tokens keep
  it black in both themes, so it bookends the compiler band.
- Reduced motion renders it already printed, with no press head.
- Open: the footer still links to `/privacy` and `/terms`; neither route exists
  in `apps/app`, so both land on NotFound. Do not ship the links before the pages.
- Open: mode=create on `/signin` is not honoured yet; the footer CTA opens the
  plain sign-in form.
