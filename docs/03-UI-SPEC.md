# UI spec (screens, components, icons)

Read `design/SKILL.md` and `design/tokens.css` first. Refs are in `design/refs/` (04-13 define the language; 01-03 are spot-illustration only). This document says what to build; the skill says how it must look and why.

## 0. Reasoning context (why the UI looks like this)
- The product is a precision drafting tool, so the interface is quiet: warm paper, ink, hairlines, type doing the work. Colour would compete with the drawing, so there is none; a single black fill means "decided".
- The signature is state: dashed = proposed, solid = committed. Charts, connectors, loaders, empty states and hovers all express it. If a decoration does not express state or structure, remove it.
- Landing is typography-led with real product fragments, not stock illustration (refs 07, 08, 11, 12, 13). Product is a calm tool (refs 04, 05, 06, 09). Isometric art is spot use only.
- Glass exists only on floating canvas chrome because only there does content sit behind it.
- Trust: no invented numbers, no cute AI character, costs shown before spending, errors say what happened and what is safe.

## 1. Layout system
- Breakpoints: 375, 768, 1024, 1280, 1920. Design mobile-first; the room is desktop/tablet first with a mobile view mode.
- Column `--col` 1200px centred; gutters `--gutter`. Spacing scale from tokens only (4/8/12/16/24/32/48/64/96/128).
- Landing sections: full-bleed, hairline rule between sections, 128px vertical rhythm desktop, 72px mobile, alternating `paper` / `ink` / `paper`.
- App shells: dashboard = left sidebar 264px (grey, ref 09) + main; room = full-bleed canvas with floating chrome.
- Radii: 6 controls, 12 cards/panels, 28 bento tiles, 999 pills.
- Focus: 2px `--ink` ring + 2px `--paper` offset on every interactive element. Targets at least 44px on touch.

## 2. Component inventory (build in `packages/ui`, each with a `/dev/kit` demo for every state, light and dark)
| Component | Spec |
|---|---|
| Button | primary (ink fill, paper text, label + arrow icon, pill), secondary (hairline border, pill), ghost (text), danger, icon-only (44px tile). States: hover (opacity .86), pressed, disabled (40%), loading (sketch-in dot) |
| IconTile | 44-52px square, `--tile`, radius 12, 1.5 stroke icon, label right |
| Tag | mono 11px uppercase, tracking .12em, dotted 1px border; variants: plain, numbered (`001`), status |
| Badge/Pill | grey `--tile`, 12px text, used for roles, plan, status |
| Input, Textarea, Select, Checkbox, Radio, Switch | 40px height, hairline border, radius 6, label above, helper/error below; error uses `--danger` text + icon |
| Avatar, AvatarStack | initials on `--tile`, 1px hairline ring; stack overlaps 8px; "+N" tile |
| Tabs | text tabs with 1px underline for active; pill variant for view toggles |
| Tooltip | black fill, paper text, 12px, radius 6, 120ms delay |
| Popover/Menu | `--surface`, hairline, radius 8, `--shadow-sheet`, icon + label rows, keyboard navigable |
| Dialog | solid paper sheet, hairline, radius 12, centred; mobile = bottom Sheet |
| Toast | bottom-centre, solid, one line + action, 4s |
| Card/Sheet | `--surface`, 1px hairline, radius 12 |
| StatCard | label, big number, ghost icon filling the right half (ref 09) |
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
| PixelField | canvas 2D hero field (spec in section 5) |
| GlassPanel / GlassPill | in-room only; tokens per canvas spec |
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

### 4.1 Landing (public root of `apps/app`)
The landing lives in `apps/app/src/landing` and renders at `/` for a visitor without a session; the same path renders the dashboard once a session exists (`Home` picks the surface). It is a drafting sheet, not a stack of cards. Light is the default; dark is the same drawing inverted.

A sticky masthead sits on a solid rule (never a floating pill): wordmark, numbered index (002 Process · 003 Compiler · 004 Commit · 005 Questions), `Sign in`, black pill `Start sketching`. Under 72rem the nav is replaced by an `Index` sheet: full-bleed paper, numbered rows, the two account actions, close button, `aria-expanded` on the trigger, Escape and link clicks close it.
1. Hero 001: mono eyebrow `• 001 · OPEN THE SHEET`, the H1 in three written lines (Geist 400, `--fs-hero`, tracking `--track-hero`, line-height .94) "Draw the plan / before you build / the product.", the lead, `Start sketching`, `See how it works`, and a mono fact line. Behind it, `PixelField` and `DitherField` halftone sides. Under the copy, a live plate: the real block cards, ring terminals and labelled wires with one dashed proposed queue and two presence cursors. Its `Commit proposal` control turns the queue solid and updates an `aria-live` line. HUD: `SHEET 001 / PLAN`, a rule, `LIVE · 2`.
2. Process 002 (`#method`): "How a sketch becomes a brief." One stage and four chapters, built like Commit 004. The stage is a dotted panel with rail labels (`SHEET 001 · ONE WIRE`) and a step counter; inside it one wire tells the story: drawn solid, the queue dashed and tagged `PROPOSED` with its cost line, the tag turning into an ink `COMMITTED` pill, and at Compile the drawing clears as the `AGENTS.md` sheet lands in its place. The mono note under the stage (an `aria-live` line, keyed per step so it fades in) names the state. Four option rows pick the step: mono number, title, one body line, active row tinted. Same option-row primitive as the weight specimen.
3. Compiler 003 (`#compiler`, `data-surface="ink"`): the one inverted band. Copy on the left, a dark code sheet on the right with a real `AGENTS.md` fragment and `PLAIN MARKDOWN / NO AI / ANY AGENT` notes.
4. Commit 004 (`#commit`): the three weights as cards (Dashed proposed, Solid committed, Ink selected) with a role line: owners and editors commit, viewers read.
5. Questions 005 (`#questions`): five numbered `<details>`: no AI needed, who can see a plan, which agents, what credits cover, export.
6. Closing plate: dashed top rule, "The plan draws itself.", the account actions.
7. Footer: the footer is a working port, full bleed, and it carries the closing story. Trees line the far quay, gulls drift over the water, a buoy and pilings sit in the water, and the ship carries a mast flag. A story band (`Fig. 003 · What the quay is for`) states the goal in three sentences: drawn in ink, questioned in dashes, committed by a person, compiled into a brief any agent can build from. The scene: the drawing fills the width and the closing ground sits on the near quay, which continues the drawing's dock tone and dot grid, so the port and the links are one place. Two gantry cranes (a portal crane over the ship, a jib crane in the yard), a container ship at the berth, container stacks drawn as blocks, water and a dock wall. One 16s loop: the portal crane lifts a dashed container off the ship and sets it down solid on the stack; the slot reopens and the loop restarts. The caption (`Fig. 002 · The quay`, the beat, the real revision) sits on the quay, then the link index, the one ask and the copyright year, and the wordmark cropped to the bottom edge as a link home. Scene geometry is scene coordinates in `port.data.ts` / `Port.tsx`; colours are tokens. Pauses off screen; below 48rem crops to the ship and the working crane. Reduced motion holds the committed frame.
Motion: one scroll director runs a single rAF loop and writes CSS custom properties and data attributes (`data-reveal`, `--shift`, `--page-progress`). No animation library and no scroll hijacking. Sections, headings and lines blur and rise in on first intersection with a short stagger; the hero plate tilts toward the pointer and both the plate and the pinned figure carry a small parallax shift; the masthead rule fills with page progress. The process stage, the weight specimen and their rows change state in CSS: border weight, fill and the `PROPOSED`/`COMMITTED` tag cross-fade on the commit duration, and the stage note fades in per step. Only transform, filter, opacity and border/background colour animate. Reduced motion removes the parallax, tilt and reveals and leaves every final state visible, with no state transitions; the ink field is pointer-driven, and touch or no-pointer renders a static patch and skips the loop.
SEO: the app shell sets one title/description; canonical, sitemap, robots and JSON-LD still need the domain pass. Performance: LCP is the H1 text; the field starts on the first pointer sample, stops when nothing is inked, and the canvas engine is never in this page's bundle.

### 4.2 Auth
Two-pane sheet on the dotted paper (owner reference, 2026-11): shadow (no border), radius 28. Left, an ink stage carrying the animated companion and two mono tags (`/ ACCOUNT · 001`, `SHARED CANVAS`), a single factual line about line weight, and `PRESENTED BY SKETCHROOM`. The companion is the `grokbot-web` Grok Bot engine (vendored, BSD-3-Clause), not a hand-drawn look-alike: gaze and head turn follow the pointer, eyes close (library `sleeping`) while the password field has focus, `writing`/`listening` while typing, `curious` on submit hover, `working` while pending, `confused` on failure, blink on submit, spin on click. Right, the account panel: wordmark, `Log in` / `Create account` text link preserving `next`, centred H1 and lead, email + password (+ name on create), a full-width ink submit (`Sign in with email` / `Sign up with email`), an `or continue with` divider, GitHub and Google rows (disabled, `Awaiting key`), and the legal line. Under 60rem the stage becomes a short band above the panel.
Wiring: Convex Auth password provider. Sign-up creates the identity, the app then calls `profiles.ensure` and routes to `next`; sign-in restores the session, and `RequireAuth` sends signed-out visitors to `/signin?next=<current path>`. The entry is the only place that knows about providers, so GitHub/Google switch on without touching the routes.
Every landing conversion path enters here: `?mode=create&next=%2F` from Start sketching, `?next=%2F` from Sign in, `/credits` for Buy credits. `next` accepts same-origin paths only (`//host` and absolute URLs fall back to `/`). States: submitting, signed in, wrong password (`That email and password do not match.`), email already used, password shorter than 8, network failure, and a disabled submit while the fields are empty.

### 4.3 Onboarding (first sign-in, 2 steps, skippable)
Step 1: name and what you build (optional single choice: web app, mobile app, API/backend, other) used only to pick a template. Step 2: choose a template room (Web app architecture, SaaS with billing, Mobile app + API, Blank). Creates the room and opens it with a 3-tip overlay (typed blocks, commit, collaborator).

### 4.4 Dashboard
Left sidebar (grey, ref 09): workspace/user switcher, search with `/` hint, nav (Rooms, Shared with me, Archive, Credits, Settings), bottom card: credits balance with dashed meter + `Buy credits` button. Main: header "Rooms", `New room` black pill, view toggle (grid/table). Stat row (StatCards): Rooms, Collaborators, Credits, Proposals this month. Usage chart: credits spent over 30 days (solid) and projected at current rate (dashed). Room grid: card with canvas thumbnail (SVG export), name, member AvatarStack, "Edited 2h ago", Open / Share. Table view uses grey pill rows. Empty: spot scene + "No rooms yet. Start from a template." + templates row.

### 4.5 Room
Per `04-CANVAS-AND-TOOLS-SPEC.md`. Share dialog: invite by email or copy link, role select (editor/viewer), member list with role menus, remove, pending invites with expiry. History panel (P1): list of snapshots (name, who, when), preview, Restore (confirm: "Restore this version? Current state is saved first."). Comments (P1): pins, thread popover, resolve.

### 4.6 Credits and billing
Header with balance (big number + dashed meter). Packs as 3 cards (read from config): name, credits, price, `Buy`. Checkout opens Paystack hosted page; return page shows status polling ("Confirming your payment...") and then the new balance or a clear failure with reference id and support link. Ledger table (date, kind, amount, balance) with paging. Receipt email on success. Never grant on return alone.

### 4.7 Settings
Tabs: Profile (name, avatar), Security (connected providers, sessions list/sign out others), Appearance (light/dark/system), AI (Hide AI toggle), Data (export my data, delete account with typed confirmation and consequences list), Notifications (P1).

### 4.8 Invite accept
Shows room name, inviter, role, `Join room` / `Sign in to join`. Expired/used tokens show a plain explanation and a request-new-invite path.

### 4.9 Legal pages (`apps/site`)
Terms, Privacy, Refund policy, Open source notices, Contact. Plain long-form typography (max 68ch), table of contents on desktop. Text from `docs/05-PRIVACY-AND-DATA.md`, to be reviewed by a lawyer before launch.

### 4.10 System states
404 ("This page isn't on the plan."), 500, offline banner, maintenance, room-not-found/no-access (no leakage of existence), rate limited, AI unavailable. Each uses a spot scene and one action.

### 4.11 Emails
Plain monochrome HTML, wordmark top, 560px column, one primary button: verification code, invite, payment receipt, low credits (P1). Plain-text alternative for each.

## 5. Landing specifics
`PixelField` (`apps/app/src/landing/PixelField.tsx`): one canvas behind the hero, no library. Cells of the dotted paper ink near the pointer with a binary digit, then fade; DPR is capped at 2, the loop stops when no cell has ink, and reduced motion, touch or a coarse pointer draw one static patch. Colours and the mono font are read from the tokens at draw time, and again when `data-theme` changes. The canvas is `aria-hidden` and takes no pointer events.
Hero plate (`SheetPlate.tsx`): one SVG on a dotted surface. It reuses the real block card language (type, name, hairline), ring terminals, midpoint wire labels, the shared spear path for cursors, and the dashed proposed state. The landing's `Commit proposal` control flips the queue to solid; every other state stays static. It is `role="img"` with a label that reports the queue state.
Small screens: the H1 stays three lines, the plate follows the copy at full column width, and the plate foot stacks; section copy and the ledger stay inside the viewport at 375.
Illustrations: the ink field, the hero plate, the port footer. No stock art, no spot scenes, no emoji.
