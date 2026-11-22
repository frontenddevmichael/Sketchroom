# B3 follow-up — typed connectors, notes and proposal undo

Completes the three gaps left open in `docs/evidence/B3/README.md`.

## What works

- Selecting a block now offers a Connection section: pick another block and one
  of the five relations (`calls`, `reads`, `writes`, `emits`, `depends`), and the
  arrow is added with explicit `startBinding`/`endBinding`, so the compiler
  resolves both ends. Duplicate relations between the same pair are refused.
- Deleting a block also deletes the arrows bound to it, so no connector can be
  left pointing at a tombstone.
- Requirement notes are created from the same palette dialog and edited as plain
  text in the inspector; the note text is the spec line. Editing a note updates
  the canvas text immediately and grows the text box when the line wraps.
- Accepting a proposal, rejecting it, deleting a block or note, and adding a
  connection each show a toast with a single-step Undo that restores the exact
  previous scene.
- The template requirement note now carries its requirement as the name, so the
  compiled spec reads "Satisfy: Keep the room usable with no AI and no credits."
  instead of the old label "Requirement".

## Checks run

- Scripted Chromium against the production build: select Room API, add
  `Room API reads Compile jobs`, Connections tab shows it and Overview counts
  4; edit the requirement note and the Export Markdown carries the new line;
  accept the proposed Email block (4 → 5 components) and Undo restores 4. No
  console or page errors.
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (52 tests), `pnpm check:tokens` and
  `pnpm --filter @sketchroom/app build`: pass.
- axe on `/room/web-app`: 0 violations at 375 and 1280, light and dark.
- Screenshots `room-{375,768,1280,1920}-{light,dark}.png` from
  `scripts/screenshots.mjs`.

## Spec panel follow-up

- Tabs are now Overview, Components, Connections, Screens, Tasks and Export.
- Tasks are derived from the canvas with the "check-off lives in your tracker"
  note; Screens lists committed screen blocks or says none exist yet.
- The panel expands to the full room (one toggle, `aria-pressed`) and Export
  downloads the whole `toFiles` pack as one Markdown bundle, with each source
  path marked in an HTML comment.
- Verified in Chromium: Screens empty message, Tasks lists `T-001`, expand and
  collapse toggle, and Download pack saves `web-app-architecture-spec-pack.md`.
  Screenshots `spec-tasks-1280-{light,dark}.png`.

## Not built yet

- Drawing a connector directly on the canvas (arrow tool ending on two blocks).
  The relation picker only creates connectors from the selected block.
- Editing an existing connector's relation or deleting it on its own.
- Proposal undo covers one action, not a whole AI changeset (B4).
- Mobile: the block inspector still overlaps the spec bottom sheet.
