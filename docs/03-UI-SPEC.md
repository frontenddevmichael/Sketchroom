# UI spec (screens, components, icons)

Read `design/SKILL.md` and `design/tokens.css` first. Refs are in `design/refs/` (04-13 define the language; 01-03 are spot-illustration only). This document says what to build; the skill says how it must look and why.

## 0. Reasoning context (why the UI looks like this)
- The product is a precision drafting tool, so the interface is quiet: warm paper, ink, hairlines, type doing the work. Colour would compete with the drawing, so there is none; a single black fill means "decided".
- The signature is state: dashed = proposed, solid = committed. Charts, connectors, loaders, empty states and hovers all express it. If a decoration does not express state or structure, remove it.
- Landing is typography-led with real product fragments, not stock illustration (refs 07, 08, 11, 12, 13). Product is a calm tool (refs 04, 05, 06, 09). Isometric art is spot use only.
- Glass exists only on the auth caption card and floating canvas chrome, because only there does content sit behind it.
- Trust: no invented numbers, no cute AI character, costs shown before spending, errors say what happened and what is safe.

## 1. Layout system
- Breakpoints: 375, 768, 1024, 1280, 1920. Design mobile-first; the room is desktop/tablet first with a mobile view mode.
- Column `--col` 1200px centred; gutters `--gutter`. Spacing scale from tokens only (4/8/12/16/24/32/48/64/96/128).
- Landing sections: full-bleed, hairline rule between sections, 128px vertical rhythm desktop, 72px mobile, alternating `paper` / `ink` / `paper`.
- App shells: dashboard family = grey ground with a segmented, collapsible sidebar bento card (same content-sized height in both modes; Workspace/Account groups collapse independently, whole sidebar collapses to an icon rail, persisted) and a backgroundless top nav row (greeting left, stat chips far right) — then main. No visible scrollbars anywhere. Room = full-bleed canvas with floating chrome.
- Dark theme (owner direction, 2026-12): the ground sits near black (`--fill-2` `#050506`, paper `#0A0A0C`); every surface above it lifts one step (`--surface` `#17171A`, `--tile` `#222226`, `--fill-3` `#232327`), and preview wells use a dedicated `--well` (`#121216`) so a card, its well and the page are three distinct fills. Elevation is read from fill, never from a border.
- Radii: 6 controls, 12 cards/panels, 28 bento tiles, 999 pills.
- Focus: 2px `--ink` ring + 2px `--paper` offset on every interactive element. Targets at least 44px on touch.

## 2. Component inventory (build in `packages/ui`, each with a `/dev/kit` demo for every state, light and dark)
| Component | Spec |
|---|---|
| Button | primary (ink fill, paper text, label + arrow icon, pill), secondary (hairline border, pill), ghost (text), danger, icon-only (44px tile). States: hover (opacity .86), pressed, disabled (40%), loading (sketch-in dot) |
| IconTile | 44-52px square, `--tile`, radius 12, 1.5 stroke icon, label right |
| Tag | mono 11px uppercase, tracking .12em, dotted 1px border; variants: plain, numbered (`001`), status |
| Badge/Pill | grey `--tile`, 12px text, used for roles, plan, status |
| Input, Textarea, Select, Checkbox, Radio, Switch | 40px height, radius 8, `--fill-2` fill with `--shadow-field` (no visible border; focus `--shadow-field-active`, error a `--danger` shadow ring), label above, helper/error below; error uses `--danger` text + icon. `filled` variant keeps the larger auth-sheet treatment |
| Avatar, AvatarStack | initials on `--tile`, 1px hairline ring; stack overlaps 8px; "+N" tile |
| Tabs | text tabs with 1px underline for active; pill variant for view toggles |
| Tooltip | black fill, paper text, 12px, radius 6, 120ms delay |
| Popover/Menu | `--surface`, hairline, radius 8, `--shadow-sheet`, icon + label rows, keyboard navigable |
| Dialog | solid paper sheet, hairline, radius 12, centred; mobile = bottom Sheet |
| Toast | bottom-centre, solid, one line + action, 4s |
| Card/Sheet | `--surface`, radius 12, `--shadow-card` carries the edge (no border; owner rule since the dashboard rebuild). Hover lifts to `--shadow-lift` |
| StatCard | bento mini-tile: label, squircle icon chip, large light numeral + unit, quiet footer row, optional corner arrow chip button |
| Table | header muted 12px; rows as grey `--tile` pills with 8px gap (ref 09); sticky header |
| EmptyState | spot isometric scene 160-240px, one-line title, one-line help, one primary action |
| Skeleton | hairline wireframe of the real layout with a slow dashed shimmer (not grey blobs) |
| Spinner/Loader | SketchIn: the mark's strokes draw in, loop |
| CreditMeter | pill with mono count; low state shows a dashed outline; click opens Credits |
| Chart | custom SVG line chart: solid grey line (actual), dashed black line (projected), hatched fill under actual (ref 09) |
| Accordion | hairline rows, plus/minus icon, 280ms |
| Frame/Cell/Section | hairline layout primitives (vertical dividers, dashed gutter guides, section rules) |
| NumberedColumn | `001` mono number, thin line icon, title 24px, two-line body, left hairline (ref 12) |
| Timeline | hairline with numbered dots; first filled, rest hollow (ref 11) |
| Bento/Tile | ink section tiles, radius 28, "+" crosshair markers (ref 08) |
| PixelField | retired with the landing deletion (2026-12); do not rebuild |
| GlassPanel / GlassPill | auth caption card + in-room only; tokens per canvas spec |
| Logo | variants mark / wordmark / plain; `currentColor`; locked artwork from `design/logo/` |
| Room components | CanvasDock, ZoomColumn, SelectionBar, CollaboratorPill, ProposalList, SpecPanel, BlockNode, ConnectorLabel, PresenceCursor, CommentPin, ShareDialog, HistoryPanel |

## 3. Icons
Library: `lucide-react`, `strokeWidth={1.5}`, sizes 16/18/20/24. Verify each name exists in the installed version; if renamed, use the nearest equivalent and keep this table updated.
| Semantic | Icon |
|---|---|
| select / hand / text / arrow / pen / eraser | MousePointer2 / Hand / Type / MoveUpRight / Pencil / Eraser |
| frame / wireframe / note / comment | Frame / LayoutTemplate / StickyNote / MessageSquare |
| block types: service / database / screen / api / queue / external | Server / Database / Monitor / Braces / Rows3 / Globe |
| zoom in / out / fit | ZoomIn / ZoomOut / Maximize |
| undo / redo | Undo2 / Redo2 |
| share / members / history / download / spec | Share2 / Users / History / Download / FileText |
| settings / credits / sign out | Settings / CreditCard / LogOut |
| add / search / more / close / chevron | Plus / Search / Ellipsis / X / ChevronDown |
| copy / delete / lock / view | Copy / Trash2 / Lock / Eye |
| arrows | ArrowRight, ArrowUpRight |
Custom (draw as SVG on a 24 grid, 1.5 stroke, round caps/joins, match Lucide's optical weight): `commit` (dashed square becoming solid), `proposed` (dashed square), `collaborator` (dot with arcs), `arcs` (three concentric arcs), `mark` (locked logo mark). Brand logos (GitHub, Google) from `simple-icons` paths, monochrome. No sparkle/magic-wand icons anywhere.

## 4. Screens
For every screen: build light and dark, 375/768/1280/1920, with loading, empty, error and offline states.

### 4.1 Landing (`apps/site`)

Rebuilt from the owner's 2026-12 refs as a static Astro 7 bundle: no hydration, no Excalidraw, no motion library. Ground `--fill-2`, sheets on `--sheet`, hairline structure, Geist; monochrome. One page: floating pill masthead (wordmark above 100px, mark below; theme toggle; native dialog menu on small screens), centred hero (live-canvas eyebrow, "Plan the system before you build it.", a dashed frame around "system" that settles solid, and a masked pixel ink field that clears the type and inks under the pointer), a real specimen window (typed blocks, a dashed proposal, Accept/Reject driven by a tested state machine), the scroll-scrubbed line-weight band (dotted PROPOSE to solid COMMIT, the block fills, SPEC.md appears), how-it-works cards, a 3×3 bento with a centre orbit, the compiler plate, credits, FAQ, a dashed frame that commits on reveal, and the floating footer sheet with an ink band of drawn hairlines and four real facts.

- The compiler plate is real output: `@sketchroom/spec` compiles a sample scene at build time; the excerpt, Copy and Download all come from that file. Proposed items are listed in a dashed card marked do-not-build.
- Credits read `config/pricing.ts` (Starter/Studio/Scale + free grant); a provisional chip shows while `PRICING_IS_PROVISIONAL`.
- Motion is reveal, not spectacle: IntersectionObserver reveals, pointer parallax on the hero fragments (fine pointers only), View Transition theme swap, Lenis smooth scrolling (paused behind the mobile menu dialog), the scroll-driven band, a staggered spec. Every path has a static final state under `prefers-reduced-motion`: Lenis is never initialised, the band is non-sticky and fully committed, the pixel field paints one static pattern, and no loop runs.
- 375/768/1280/1920 in light and dark. The demo swaps to a compact SVG under 44rem; the band is static under 44rem; there is no horizontal overflow. App links use `PUBLIC_APP_ORIGIN` (default `http://localhost:5173`), with `?mode=create&next=/` for sign-up. The app's signed-out `/` forwards back to the site when `VITE_SITE_URL` is set (dev default `http://localhost:4321`), otherwise to `/signin`.
- Evidence: `docs/evidence/landing-2026-12/` (10 runs, including the open menu and reduced motion): 0 axe violations, 0 horizontal overflow, 0 console errors. Rerun with `node scripts/landing-evidence.mjs` while the site dev server is running.

### 4.2 Auth
Full-viewport page ground painted by `MicroSlats` (`apps/app/src/routes/MicroSlats.tsx`, ported to strict TypeScript from React Bits, `ogl` dependency; wired in `AuthBackdrop.tsx`): a field of small rounded-square slats (7×7, 3px gap, roundness .3), monochrome colours read from tokens at runtime and re-read on theme change — light: `--fill-4` slats on `--paper` catching `--ink-2` on the crests; dark: `--fill-4` on `--night` lifting to `--ink`. Preset `swell`, speed 0.5, scale 1.4, swirl 0.2, lean 0.1, 1.6s intro. The pointer stirs the field and a click splashes; reduced motion draws one static frame and disables the fluid. The field is disturbance-gated (`uIdle` envelope in the field shader): a 2.2s initial stimulus on load coincidentally reveals it with the intro sweep, pointer movement/clicks re-reveal it, and at rest it settles to a ~6% ghost — near-invisible; reduced motion holds the ghost. The canvas is `aria-hidden`; the fixed layer is `pointer-events: none` and sits behind the sheet; with no WebGL2 the layer stays empty and `--paper` shows through.

Over it, one opaque borderless sheet (`--surface`, radius `--r-sheet`, `--shadow-sheet-lg`, no border; `min(60rem, 100%)` centred, `min(38rem, calc(100dvh - var(--sp-24)))` tall against a fixed `--sp-12` block padding so the page never scrolls at any viewport height (the form pane scrolls internally, scrollbar hidden, only if a very short viewport squeezes it); inline padding `clamp(var(--sp-6), 3vw, var(--sp-12))` desktop, `--sp-4` below 60rem). The auth page is set in Inter (`--font-auth`, `@fontsource-variable/inter`); its controls and spacing are scaled ~8% via `calc()` (form max-width `20rem * 1.08`, panel padding `clamp(var(--sp-4), 3vw, var(--sp-12))`, gap `--sp-6 * 1.08`, target controls `1.08×`) while type is reduced below token sizes (heading `--fs-auth`, input `0.9× --fs-body`, labels/status/switch `0.92× --fs-sm`, legal `0.92× --fs-tag`, caption statement `0.9×`); other routes stay on Geist. Switching log in / create remounts the form body keyed by mode and blur-fades it in (`--t-commit` with `--blur-in`, off under reduced motion). Two panes:
- Left, the account form: wordmark + `ThemeToggle` as a borderless disc on `--fill-3` with `--shadow-sheet`; H1 `Welcome back` / `Create an account` (`--fs-auth`, weight `--fw-display`, tracking `1.5×`); filled `Input` fields (`variant="filled"`: `--fill-2` fill, radius `--r-3`, no visible border, `--shadow-field` at idle → `--shadow-raise` on hover → `--shadow-field-active` (ink ring + lift) on focus; placeholders `Your name`, `you@studio.com`, `Your password`), password with a trailing show/hide eye button inside the field; full-width ink submit `Log in` / `Create account` with `--shadow-raise`; switch link preserving `next`; legal line in `--ink-2`. No social rows (no OAuth provider is wired).
- Right, `AuthSlides`: a photograph pane flush to the sheet's top, right and bottom edges (`border-radius: 0 var(--r-sheet) var(--r-sheet) 0`; no frame margin) cycling three owner-supplied abstract photographs (`public/auth/proposed.webp` flower, `committed.webp` dancer, `presence.webp` portrait) with a slow 8s Ken Burns drift. Each slide carries one factual line about line weight; image and line blur-fade together (`--t-reveal`) and swap on one timer. The statement, segment meter and two circular `--target` controls (previous / next) sit directly on the photograph (inset `--sp-4`) over a subtle foot shade (`linear-gradient(to top, --night 54%, transparent 58%)`) that carries text contrast — no caption card. Rotates every 6s; pauses on hover and when the tab is hidden; the controls still step manually. Reduced motion does not auto-play and drops drift and transitions.
- Under 60rem the sheet stacks at viewport height (`calc(100dvh - var(--sp-8))`, rows `auto`/`1fr` with a `--sp-32` photo floor, so the form takes the height it needs): form first in DOM and on screen, photo pane below flush to the sides and bottom (`--r-bento` bottom corners), caption inset `--sp-3`. In portrait the photograph instead backs the whole sheet (absolute, sheet radius) and the panel itself stays transparent — no card — under a feathered surface wash baked into the photo shade (70% → transparent by 85% height, 94% under reduced transparency; labels/switch/legal take `--ink` there) so inputs, text and buttons stay legible on every frame; desktop and short landscape keep the opaque two-pane split. Short windows (`max-height: 44rem`) tighten panel/form gaps (and desktop block padding); short landscape (`orientation: landscape`, `max-height: 32rem`) stays two-pane and compact; the legal line drops in short landscape, stacked ≤36rem, and stacked create ≤44rem so the form fits whole. Verified 320×568 → 1920×1080, both modes: no page scroll, submit visible (only 390px-tall landscape create and 568px create scroll inside the pane, scrollbar hidden). Phrase and photo blur-fade together on slide change (`--blur-in`).

Wiring: Convex Auth password provider. Sign-up creates the identity, the app then calls `profiles.ensure` and routes to `next`; sign-in restores the session, and `RequireAuth` sends signed-out visitors to `/signin?next=<current path>`. The entry is the only place that knows about providers, so GitHub/Google switch on without touching the routes.
`next` accepts same-origin paths only (`//host` and absolute URLs fall back to `/`). States: submitting (button loading), signed in, wrong credentials (`That email and password do not match an account.`), create failure (`That account could not be created. It may already exist, or the password is shorter than eight characters.`), network failure.

### 4.2.1 Auth specifics
`MicroSlats.tsx` keeps the library's fluid and slat shaders verbatim; the wrapper is strict TS with typed props, no hex/rgb literals in source (callers pass token values), and a `prefers-reduced-motion` listener so a mid-session change stops the wave. It is lazy in effect (one canvas, DPR capped by a 4.5 MP budget, rAF stopped when off-screen or static) and never blocks the sheet. Tokens added: `--font-auth`, `--fs-auth`, `--fw-bold`, `--shadow-field`, `--shadow-field-active`. Evidence: `docs/evidence/auth-rebuild/` (375/768/1280/1920, light + dark, create, error, slides, focus, reduced motion).

### 4.3 Onboarding (first sign-in, 2 steps, skippable)
Step 1: name and what you build (optional single choice: web app, mobile app, API/backend, other) used only to pick a template. Step 2: choose a template room (Web app architecture, SaaS with billing, Mobile app + API, Blank). Creates the room and opens it with a 3-tip overlay (typed blocks, commit, collaborator).

### 4.4 Dashboard
One workspace screen (owner direction, 2026-12, following the `dash.jpg` ref anatomy): every workspace list lives on `/` as anchored sections — Your rooms, Shared with me, Archive — and the sidebar Workspace items scroll to them (scrollspy + click jump, hash-aware on load). `/shared` and `/archive` redirect to `/#shared` / `/#archive`. Shell: grey ground; only the sidebar is a bento card (no sheet, no bar background). Sidebar card is segmented — Workspace (Rooms/Shared/Archive anchors with count badges) and Account (Credits with balance badge, Settings) groups with chevron-collapsible bodies — and collapsible as a whole to an icon rail (persisted in `sr-sidebar`); same fixed height in both modes (content-sized, capped by viewport; only width animates); below the segments sit the credits-balance card and the profile row. The nav row is backgroundless: greeting text left (no avatar), stat chips far right (Rooms/People/Proposals counts + credits balance — the only place stats live; no duplicate stat tiles in the page), and search lives in the sidebar (`/?q=`, `/` focus). Main column capped at `--col`: page head ("Rooms" + Export + `New room` opening the templates modal), then one full-width Recent rooms card merging rooms + edits (latest 6 by update, local filter; each row: icon, name, owner, last-edit label, corner arrow chip; two-per-row split on wide screens, one column narrow). Room cards (`RoomCard`): dot-grid well showing the room's own canvas geometry as a live vector thumbnail (`CanvasPreview`: typed blocks with glyph and name, orthogonal connectors with ring terminals, dashed proposals / solid commits, bounds fitted by viewBox, fed by the bounded `elements.previews` query — no stored screenshots, no Excalidraw in this bundle), role pill top-left, corner arrow chip top-right, name, member stack + count, "Edited …" subline, black Share pill + Open + owner archive/restore icon; an empty room falls back to the dashed ghost well. Table view (Your rooms only) uses grey pill rows (`RoomRow`). Your-rooms empty: diagram scene + create; search-miss: own empty state with clear. Shared/Archive sections always render (anchors must exist); their empty states are borderless illustrated scenes (dashed-to-solid handoff with presence arcs; dashed-lid crate) on the dot grid — no card, no shadow. Share (owner) opens `ShareDialog` (create invite link, pending invites + revoke, roles, two-step remove). New room opens `TemplatesModal` (`size="lg"`: room name first, then a 2×2 of template cards; each card reuses `CanvasPreview` through `templateScene()`, so the preview is the layout it seeds, plus block/connector counts — ink ring and stamped check on selection; the body scrolls under a pinned footer). The "Start something new" tiles use the same renderer in an auto-fit grid (4-up wide, 2-up narrow). Choosing a starter creates the room, then seeds typed blocks + bound connectors through the room's own scene builders (`app/templates.ts`, Excalidraw lazy-imported at create time so the dashboard bundle stays canvas-free) via `elements.push`. Not built: email delivery of invites (Resend not wired).

### 4.5 Room
Per `04-CANVAS-AND-TOOLS-SPEC.md`. Share dialog: invite by email or copy link, role select (editor/viewer), member list with role menus, remove, pending invites with expiry. History panel (P1): list of snapshots (name, who, when), preview, Restore (confirm: "Restore this version? Current state is saved first."). Comments (P1): pins, thread popover, resolve.

### 4.6 Credits and billing
Header with balance (big number + dashed meter). Packs as 3 cards (read from config): name, credits, price, `Buy`. Checkout opens Paystack hosted page; return page shows status polling ("Confirming your payment...") and then the new balance or a clear failure with reference id and support link. Ledger table (date, kind, amount, balance) with paging. Receipt email on success. Never grant on return alone. Implemented: real `credits.balance` + `CreditMeter`, packs with ink icon tiles and derived per-credit price, ledger rows (latest 100) with running balance walked back from the current balance, honest dashed empty states. Buy stays disabled with the footnote until Paystack keys are wired (no fake checkout).

### 4.7 Settings
Segmented rail + one vertical scroll (sticky rail, IntersectionObserver scrollspy, click smooth-scrolls respecting reduced motion; horizontal pill rail on small screens), one shadowed panel card per section: Profile (avatar upload via `settings.avatarUploadUrl` → Convex storage → `updateAvatar`/`removeAvatar`, name wired to `profiles.me`/`settings.updateProfile`), Security (honest status rows; provider/session management has no backend yet, sign-out-others stays disabled), Appearance (system/light/dark choice tiles, local; plus Motion System/Reduced/Full — `sr-motion` storage, `:root[data-motion="reduced"]` zeroes the duration tokens in this browser), AI (Hide AI wired server-side via `settings.setHideAi` + `profiles.me`), Data (export downloads `settings.exportData` as JSON; delete account typed confirmation wired to `settings.deleteAccount`, then sign-out to `/signin`), Notifications (P1).

### 4.8 Invite accept
Shows room name, inviter, role, `Join room` / `Sign in to join`. Expired/used tokens show a plain explanation and a request-new-invite path. Implemented at `/invite/:token` (`routes/InviteAccept.tsx`): public `invites.preview` query (the token is the capability; room name/role/inviter only), states invalid/used/expired/valid, sign-in and create-account return via `next`, join calls `invites.accept` and lands in the room.

### 4.9 Legal pages (`apps/site`)
Terms, Privacy, Refund policy, Open source notices, Contact. Plain long-form typography (max 68ch), table of contents on desktop. Text from `docs/05-PRIVACY-AND-DATA.md`, to be reviewed by a lawyer before launch.

### 4.10 System states
404 ("This page isn't on the plan."), 500, offline banner, maintenance, room-not-found/no-access (no leakage of existence), rate limited, AI unavailable. Each uses a spot scene and one action.

### 4.11 Emails
Plain monochrome HTML, wordmark top, 560px column, one primary button: verification code, invite, payment receipt, low credits (P1). Plain-text alternative for each.

## 5. Landing specifics (retired)
Section 5 described `PixelField` and `SheetPlate` in the deleted `apps/app/src/landing` tree. Those files are gone with the landing deletion (2026-12); the account backdrop is specified in 4.2.1.
Illustrations: the ink field, the hero plate, the print-pass footer. No stock art, no spot scenes, no emoji.
