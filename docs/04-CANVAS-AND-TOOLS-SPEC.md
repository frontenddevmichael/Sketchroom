# Canvas and tools spec (the room)

Engine: Excalidraw 0.18 with our own chrome. Sketch lines drawn clean (roughness 0). Glass is allowed ONLY on floating canvas chrome here.

## Decisions
- Direction: plan to agent-ready spec. Typed blocks compile into a spec. Dashed = proposed, solid = committed.
- Manual items are committed from creation (solid). Dashed = proposed by the AI, or a deliberate person-set Draft (optional, off by default).
- Spec lives in a right-hand side panel, expandable to full screen. Mobile: view, comment, accept/reject only.
- The canvas works fully without AI (see section 1a).

## 1a. Works without AI
Every feature except the collaborator works with AI off, out of credits, or never used. Typed blocks, connectors, notes, frames, comments, follow mode, history, sharing and export need no AI call. The Spec panel is compiled by deterministic code and Export works with zero credits. No tool or export is gated by credits. Zero credits or provider outage disables only collaborator actions, with no error banner elsewhere. A Hide AI setting (per user, and per room by admins) removes the pill, Ask AI action, shortcut and credits meter; the right panel then shows only Spec. Open pricing decision: free-tier room/member limits.

## 2. Layout
Canvas fills the viewport: `--paper` with `--dot` grid, never glass.
| Region | Contents | Surface |
|---|---|---|
| Top-left | mark, room name (editable), save-status mono tag | paper |
| Top-right | collaborator avatars, Share, credits meter | glass pill |
| Bottom-centre | tool dock with zoom % | glass pill (ref 06) |
| Right | element properties rail: content, colour, geometry, type, connector relation, reset/delete (desktop only) | glass sheet |
| Top-right | Spec panel behind a header button, opens beside the rail | glass sheet |
| Left-middle | vertical zoom column (ref 04) | glass |
| Above selection | selection bar: Commit, Ask AI, Comment, Group | glass bar |
| Bottom-left | undo/redo | glass pill |
| On block select | properties popover | solid sheet |
At most three glass surfaces visible at once; collapse panels to free the budget.

## 3. Tools
| Tool | Key | Behaviour |
|---|---|---|
| Select | V | move, resize, multi-select, lasso |
| Hand | H / Space | pan |
| Text | T | free text |
| Arrow | A | arrow; typed connector when it ends on two blocks |
| Pen | P | freehand, smoothed (not read as structure) |
| Eraser | E | erase strokes |
| Frame | F | titled region; exportable; can scope the collaborator |
| Block palette | B | typed blocks |
| Wireframe kit | W | screen frame, button, input, card, list |
| Note | N | requirement note (becomes a spec line) |
| Comment | M | pin to point or block |
| Collaborator | Cmd/Ctrl+K | open the AI pill, scoped to selection if any |
| Commit | C or Cmd/Ctrl+Enter | promote selected dashed items to solid |
Dock groups: Select, Hand, Connect; Rectangle, Ellipse, Diamond; Text, Pen, Frame; Sticky note, Typed block, Canvas style. Connect turns an arrow drawn between two blocks into a typed connector with the relation chosen in Canvas style. Canvas style sets stroke, fill, width and relation for the selection and the next shape, plus two native colour fields (stroke, fill) and Reset. Active tool: black fill. Icon tiles 44px, `--tile`.

Custom colour is the owner's explicit exception to the monochrome rule, kept as narrow as possible: a person picks it per element, it is stored as data (`sr.paint` for blocks/notes, engine `strokeColor`/`backgroundColor` for shapes), it is validated as a hex value or `transparent`, and the compiler never reads it. Card text colour is computed from the fill's luminance (`--paint-on-dark` / `--paint-on-light`), so a dark fill keeps readable type in either theme. System paint stays token ink.

## 4. Typed blocks
Types: Service, Database, Screen, API, Queue, External. Fields: id, type, name (required), responsibility, notes, status, owner?, links. Stored in `customData.sr` (see architecture). Committed = solid 1.25px outline on `--surface`. Proposed = dashed 1px, no fill. Selected = black outline, eight handles. Type glyph top-left in a small tile. Block size defaults 200x96, snap to an 8px grid.

## 5. Connectors
Types: calls, reads, writes, emits, depends on. Label as a pill on the line midpoint with a "..." handle (ref 04), ring terminals at ends (ref 05). Orthogonal routing default, straight toggle. Dashed until both ends and type are committed. Hover shows a black tooltip with the relationship in words.

## 6. Collaborator (the only place AI lives)
One participant in the room, not a mascot and not separate panels. Its own cursor (the mark's dot with signal arcs) moves to where it proposes.
- States: idle (dot), thinking (arcs pulse), proposing (count badge), blocked (slashed dot when out of credits/offline; no error banner).
- Surface: draggable glass pill; collapsed = dot + state; expanded = three actions with mono cost tags shown before running; snaps to corners or docks beside selection; position saved per user; Cmd/Ctrl+K opens; counts as one glass surface; never opens, moves or speaks on its own (at most a small dot when it has a suggestion).
| Action | Does | Credits |
|---|---|---|
| Build from prompt | description to dashed blocks/connectors | yes |
| Write build prompt | committed structure to a prompt for a chosen coding agent; orders tasks, flags gaps | yes |
| Review plan | typed structure to dashed notes attached to blocks for gaps | yes, smaller |
- Two layers: Export spec (no AI, free, deterministic, always available) and Build prompt (AI, labelled AI-written, built from the export; the plain export always sits beside it).
- Only typed blocks, connectors and notes count as structure; freehand is ignored and the collaborator lists what it ignored.
- Proposal flow: prompt, server credit check, dashed proposal placed in free space with signal arcs, changeset list (added/changed/removed) with per-item and all-at-once Accept/Reject, Accept triggers the commit moment (about 120 ms settle), Reject fades out, whole proposal is one undo step. The AI never edits committed items directly; it proposes changes as dashed overlays. Ignored proposals stay dashed forever; never silently committed.
- Build order: ship a simple docked pill first; add dragging, docking, cursor movement after the core works.
- Optional polish: gaze (the dot drifts toward the block it reasons about), small settle on accept, one line of dry status copy. Reduced motion: final state.
- Decided against: 3D/cartoon avatars.

## 6a. Cursor and trail
One cursor. The canvas hides the system cursor and draws `CanvasCursor`: the Figma-style arrow with the person's `YOU` tag, positioned from the pointer event itself (no spring, no offset), hidden over text fields so their caret and native cursor return. Collaborators keep the spearhead in `CursorLayer`. The pointer trail is a mode, not a default: the `Spline` dock tile toggles a 460ms fading ink trail on its own canvas; it is off on load and off for coarse pointers and reduced motion.

## 7. Spec panel
Section rail: six glyph tabs (Overview, Components, Connections, Screens, Tasks, Export); the label is the accessible name and tooltip, and the active tab is the only black fill in the sheet. The head carries a compile-state chip (Clean, or warnings in `--danger`), never a component count.

Overview is a picture, not a table: a ring of committed ink against a dashed draft arc with the total inside, a four-row legend (Committed, Proposed, Links, Tasks), and a strip of block-type glyphs with counts. Components: one tinted card per committed block (type glyph tile, name, responsibility). Connections: from glyph and name, relation pill, arrow, to name and glyph. Tasks: pending mark plus title. Export: Markdown pack (agent instruction file, per-component files, task list) plus PNG/SVG of the canvas. Marketing copy, placeholders or invented numbers never enter the sheet. Proposed items sit below in dashed rows. Expand to full screen.
## 7a. Credits UI
Meter top-right; cost tag before any AI action; zero balance replaces the prompt box with a buy action.

## 8. Glass tokens
Use `--glass-fill`, `--glass-blur` (20px), `--glass-border`, `--shadow-float`, radius 12 (pills 999). Monochrome only; never animate blur (animate opacity/transform); fallback to solid under reduced transparency, unsupported backdrop-filter, and low-power devices; 4.5:1 contrast against worst-case content (test over a dark and a busy drawing); never glass on glass.

## 9. Presence
Who is here comes from `roomPresence` heartbeats (docs/01 section 5): one row per open tab, 2.5 s per tab (background tabs included), idle after 45 s without a pointer move, row removed on leave, rows older than 15 s hidden and purged by cron. Two tabs of the same member see each other; a closed tab disappears after the 15 s TTL. The header's `Live · n` counts the members the list returns plus you; the Share dialog lists the real member rows.

Cursors: other people get a black spearhead (tip on the pointer) + name tag + small arcs; people differ by initials, head style (solid, outlined, hatched, dotted) and grey step, not hue. **Your own pointer is the same drawn spearhead** (solid ink, `YOU` tag): the system cursor is hidden over the room (canvas and both bars), so exactly one pointer shows and its tip sits on the hot spot. One module owns this (`room/pointer`): a pure rule picks `spear`, `engine` or `hidden`. Where the engine wants its own cursor it shows that instead: `nwse/nesw/ns/ew-resize` and `grab` on the selection handles, `grab/grabbing` on the hand tool, `crosshair` for shape tools, `move` over a selected item. Text fields own the caret and hide the arrowhead. The drawn pointer covers the canvas, the bottom dock and the side rail; modal dialogs sit outside it and keep the system cursor. A short ink trail (`PointerTrail`, one canvas, 460ms fade, time-throttled) follows the pointer over the canvas as movement feedback; it is skipped for touch and reduced motion. Other users' selections show as dashed outlines with their tag. Follow mode via avatar click, Esc to stop. Save status: Saved, Saving, Offline (changes kept locally, merged on reconnect). Override Excalidraw collaborator colours to grey ramp.

## 10. Keyboard
Tool keys above; Cmd/Ctrl+Z/Shift+Z undo/redo; +D duplicate; +G group; Delete; ? opens shortcuts; Esc deselect/close. Everything keyboard-reachable; focus ring 2px ink + 2px paper offset.

## 11. Mobile
View, pan, zoom, read spec, comment, accept/reject proposals. No drawing. Bottom sheet replaces the side panel. 44px targets.

## 12. States
Empty room: small isometric line scene with one dashed block, "Nothing drawn yet. Start with a block.", actions Add a block, Ask the collaborator (hidden if Hide AI). Loading: sketch-in draw of the mark. Offline: mono tag, changes kept. Collaborator failure: says what failed and that no credits were spent (or refunded). No credits: buy action.

## 13. Budgets
First interactive canvas under 2.5 s; 60 fps with 500 elements and three glass surfaces; screen-reader outline of canvas content in the Spec panel; reduced motion: final states.

## 14. Acceptance
1) Every tool works by key and in dock/More. 2) Typed block, connector and note appear in Spec after commit. 3) A proposal can be partially accepted and fully undone. 4) Zero credits blocks AI before any call. 5) Max three glass surfaces; solid fallback works. 6) Two browsers converge, cursors and selections visible. 7) Mobile shows no drawing tools; accept/reject works. 8) axe clean; keyboard-only works. 9) With AI disabled, checks 1, 2, 6, 7, 8 still pass with no errors shown. 10) Collaborator checks: three actions with cost shown first; draggable with persisted position; second user sees its cursor and state; simultaneous requests queue; plain export matches the build prompt's facts; Hide AI removes every trace.
