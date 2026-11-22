# B3 evidence — typed blocks and the spec panel

The canvas is now usable without AI or a backend: blocks carry typed
`customData.sr`, commit/proposal state maps to line weight, and the Spec panel
compiles the committed structure on every scene change.

## What works

- Add a typed block from the dock: six types (service, database, screen, API,
  queue, external), committed solid, placed on an 8px grid, named by type.
- Select a block to edit name and responsibility in the inspector, or delete it.
  Proposed items get Accept/Reject instead; Accept flips the stroke to solid and
  moves the item into the compiled spec.
- Spec panel tabs: Overview (counts + compiler warnings), Components
  (responsibility per block), Connections, Export (deterministic Markdown, copy).
- The proposed Email block in the web-app template is a live accept/reject test.

## Checks

- Clicked through in Chromium against the production build: add block 4 -> 5
  components, orphan warning appears, Export Markdown contains the new block;
  selecting a block opens the inspector; Accept moves proposed 2 -> 1 and
  committed 4 -> 5. No page errors.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm check:tokens`: pass.
- axe on `/room/web-app`: 0 serious/critical, light + dark, 375 + 1280.

## Screenshots

`room-{375,768,1280,1920}-{light,dark}.png` from `scripts/screenshots.mjs`;
`typed-block-1280-light.png` after adding a Database block.

## Not built yet

- Connector drawing with typed relations (schema and compiler are ready).
- Notes, requirements and task editing in the panel.
- Undo of a whole proposal as one step; proposals from the AI (B4).
- Persistence: reload returns the template scene.
