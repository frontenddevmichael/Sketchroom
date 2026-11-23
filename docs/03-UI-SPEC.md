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

### 4.1 Landing (`apps/site`)
Nav: solid hairline pill, wordmark left, links (Product, How it works, Pricing, FAQ), `Sign in` text, black pill `Start sketching`. Mobile: menu sheet.
1. Hero. Mono eyebrow `/ 001  LIVE PLANNING CANVAS`. H1 (Geist 400, `--fs-hero`, tracking -0.04em, 3 lines max): "Draw the plan before you build the product." Sub (lead, `--ink-3`... use `--ink-2` for accessibility): "A live canvas where your team sketches architecture and the AI proposes in dashed lines, until you commit it in ink." Primary `Start sketching →`, secondary text `Watch a room`. Behind: PixelField. Around: 3 to 5 floating canvas fragments (section 5), tilted 2-6 degrees, faded toward edges.
2. Numbered columns (4, hairline-divided). 001 Sketch: "Draw services, databases and screens as typed blocks. What you place is real from the first stroke." 002 Propose: "Describe a system and the collaborator proposes it in dashed lines. Nothing becomes real until you say so." 003 Commit: "Accept, reject or edit each proposal. Commit turns dashed into solid." 004 Export: "The committed plan compiles into a spec your coding agent can build from." Under it, the Timeline (dashed to solid).
3. Ink section (`data-surface="ink"`): H2 "A planning tool that shows its work." Bento of 4 tiles (radius 28): Live cursors; The collaborator; Every change reversible; Spec for agents. Each tile has a fragment or spot illustration and a mono label. "+" markers at tile corners.
4. Try it: embedded mini canvas (real Excalidraw-free mock: a lightweight SVG block diagram) where the visitor drags a block, clicks "Propose a queue" (scripted, no API), accepts it (commit moment). Caption: "No sign-up. Nothing leaves your browser."
5. Pricing: H2 "Pay for AI, not for drawing." Copy: the canvas and spec export are free; credits pay for the collaborator. Cards from `config/pricing.ts` (packs, per-action costs). Paystack mention in the footer of the section. No placeholder amounts in source: read from config.
6. FAQ (accordion): Does it work without AI? Yes, everything except the collaborator. Who can see my plans? Only people you invite. Which coding agents does it work with? Any; the export is plain Markdown. What do credits cover? Only collaborator actions; cost is shown before you run one. Is my data used to train models? (Publish only after verifying the AI provider's data-use terms; otherwise omit this item.) Can I export my plan? Yes.
7. Final CTA inside a dashed frame: "Start with one block." button `Start sketching →`.
8. Footer: ink strip: wordmark, links (Product, Pricing, Docs?, Privacy, Terms, Refunds, Open source, Contact), copyright with the real year.
Motion: GSAP/Lenis per stack doc; hero text reveal letter by letter once; fragments float 8px at 6s loops; section H2 reveals; nothing scrubs except fragments parallax (max 24px).
SEO: unique title/description, OG image from hero, JSON-LD (SoftwareApplication, Organization), sitemap, robots, canonical. Performance: LCP is the H1 text; fonts preloaded; PixelField starts after first paint and pauses offscreen; Lighthouse mobile >= 95/100/100/100.

### 4.2 Auth
Two-pane sheet on the dotted paper: shadow (no border), radius 28. Left, the canvas board (desktop and 768; hidden under 26rem): a dashed proposed block, a solid committed block with a shadow plane, a dashed-to-solid `feeds` connector, two spearhead cursors with name tags and signal arcs, and a dashed `compiles → AGENTS.md` strip. Keys under it read Proposed (dashed) and Committed (solid). Right, the account panel: wordmark, eyebrow, H1 (`Back to the room.` / `Make a room.`), pill mode switch preserving `next`, provider rows (GitHub, Google; disabled and marked `Not connected` until keys exist), a dashed divider, email field + submit, an inline status, `Continue without an account` with the honest consequence, and the legal line.
Every landing conversion path enters here: `?mode=create&next=%2F` from Start sketching, `?next=%2F` from Sign in, `/credits` for Buy credits. `next` must be a same-origin path or it falls back to Rooms. States: loading, code sent, wrong/expired code, rate limited ("Too many attempts. Try again in N minutes.").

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
PixelField: grid cells 16px; each cell starts paper; cells within 120px of the pointer ink to `--ink` and show a tiny `0`/`1` (mono 9px); ink decays over 900ms; cap at 60fps and DPR 2; pause via IntersectionObserver when offscreen; touch inks at the touch point; reduced motion/no pointer: render a static pattern (a deterministic noise mask shaped like a dashed-to-solid gradient, left dashed, right solid); never overlaps or reduces contrast of the headline (reserve a text-safe mask).
Hero fragments (real components, not images): (a) committed Service block "Payments" solid, (b) proposed Queue block dashed with arcs, (c) connector between them with pill label "emits" and ring terminals, (d) collaborator pill "Proposing 3 items", (e) cursor tag "Ada". Positions defined per breakpoint; on mobile show (a)(b)(c) only.
Illustrations: isometric spot scenes only in bento tile 1, empty states, OG image.
