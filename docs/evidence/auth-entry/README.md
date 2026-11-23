# Auth entry and spearhead pointer

Task: make every landing conversion path enter the product through auth, redesign
the auth screen, and replace the pointer mark with a spearhead.

## What the screen does

- `/signin` is one sheet with two planes: the canvas board (dashed proposed block
  → solid committed block, dashed-to-solid `feeds` connector, two spearhead
  cursors with name tags and arcs, `compiles → AGENTS.md` strip, Proposed /
  Committed keys) and the account panel (mode switch, provider rows, email code,
  inline status, continue-without-an-account, legal line).
- `mode` selects `Back to the room.` / `Make a room.`; `next` is a same-origin
  path only (`//host` and absolute URLs fall back to `/`).
- Landing: `Sign in` → `?next=%2F`, `Start sketching` → `?mode=create&next=%2F`,
  `Buy credits` → `?next=%2Fcredits`. The shell's Sign in link carries the current
  path. Target origin comes from `PUBLIC_APP_ORIGIN`, dev fallback
  `http://localhost:5173`.
- Under 60rem the board is dropped and the panel becomes one centred column on
  the dotted paper (the desktop diagram does not survive the crop).

## Cursor

- `SPEAR_PATH` is one glyph used by the presence layer, the new `CanvasPointer`,
  the landing custom cursor, the hero/film scene cursors and the bento orbit
  cursors: tip on the pointer coordinate, one blade, a notch and a short stem.
- `CanvasPointer` hides the native arrow only while the engine reports a plain
  cursor. Crosshair, grab, resize and text cursors stay native; the hide is
  undone by writing the inline cursor back only when it is still `none`.

## Checks

- `pnpm typecheck`, `pnpm lint` (0 errors, 1 pre-existing warning in
  `scripts/a11y.mjs`), `pnpm test` (62 passed), `pnpm check:tokens`, app and site
  builds.
- axe: 0 violations, 375 and 1280, light and dark.
- Screenshots: `signin-{375,768,1280,1920}-{light,dark}.png`,
  `presence-spears-1280-{light,dark}.png`.
- Browser probes: landing nav hrefs carry the app origin and return path;
  `?mode=create&next=%2Fcredits` shows `Make a room.` + `Create account`;
  `?next=//evil.example` skips to `/`; room canvas reports `data-visible="true"`
  over a plain canvas, `false` with an engine crosshair, then `true` again.

## Limits

- Auth cannot complete: no Convex Auth tables, `auth.config.ts`, client provider
  or provider keys exist yet. The provider rows are disabled and marked
  `Not connected`; the email form explains that no message can be sent. The skip
  link states that nothing is saved and no credits are granted.
- Terms and Privacy are named but not linked, because the app origin and legal
  URLs are still `TODO_OWNER`.
- The pointer was verified by synthetic pointer events and computed styles, not
  by a recorded human session; the native arrow shape itself is not in any
  screenshot.
