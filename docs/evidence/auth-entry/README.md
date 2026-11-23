# Auth entry and spearhead pointer

Task: make every landing conversion path enter the product through auth, rebuild
the auth screen, replace the pointer mark with a spearhead, and wire sign-in.

## What works today

- Convex Auth (`@convex-dev/auth@0.0.98`) with the **Password** provider: email +
  password, no third-party keys. `convex/auth.ts`, `convex/http.ts`,
  `convex/auth.config.ts` and the `...authTables` set are pushed to
  `dev:quick-cricket-301`.
- `/signin` is one sheet with two planes: the canvas board (dashed proposed block,
  solid committed block, dashed-to-solid `feeds` connector, two spearhead cursors
  with tags and arcs, `compiles → AGENTS.md`) and the account panel (mode switch,
  `Awaiting key` GitHub/Google rows, email + password, inline status, legal line).
- Sign-up: identity created, `profiles.ensure` writes the profile, `next` opens.
  Sign-in: session restored from the stored refresh token. Sign-out returns to
  `/signin?next=%2F`. `RequireAuth` wraps every product route; `/signin`,
  `/dev/kit`, `/spike` and 404 stay public.
- `mode` selects `Back to the room.` / `Make a room.`; `next` is a same-origin path
  only (`//host` and absolute URLs fall back to `/`).
- CSP in `apps/app/index.html` allows `https://*.convex.cloud wss://*.convex.cloud`
  in `connect-src`; without it the Convex HTTP client's auth calls are blocked.

## Cursor

- `SPEAR_PATH` is one glyph used by presence (`CursorLayer`), `CanvasPointer`, the
  landing plate and the method figure: tip on the pointer coordinate, one blade, a
  notch and a short stem.
- `CanvasPointer` sets `data-sr-pointer` on the element whose cursor is plain; CSS
  (`cursor: none !important`) hides the native arrow. The engine's inline cursor is
  read every move, so crosshair, grab, resize and text tools keep their own cursor
  and hide the spear. Time-throttled (16 ms), not rAF-throttled.

## Checks

- `pnpm typecheck`, `pnpm lint` (0 errors, 1 pre-existing warning in
  `scripts/a11y.mjs`), `pnpm test`, `pnpm check:tokens`, app and site builds.
- Browser probe on `/room/web-app`: plain canvas → `data-sr-pointer="true"`,
  computed `cursor: none`, spear `data-visible="true"`; inline `crosshair` →
  attribute removed, computed `crosshair`, spear hidden; back to plain → spear
  again.
- Screenshots: `signin-{375,768,1280,1920}-{light,dark}.png`,
  `presence-spears-1280-{light,dark}.png`.

## Limits

- GitHub/Google and magic-link email still need `AUTH_GITHUB_ID/SECRET`,
  `AUTH_GOOGLE_ID/SECRET`, `RESEND_API_KEY`; the rows are disabled rather than
  pretending.
- The existing test identity (`owner@sketchroom.test`) shows the name `Member`
  because it was created before the profile callback read `identity.name`; new
  sign-ups carry their name.
- Terms/Privacy links point at the site's legal pages; no lawyer review yet.
- The cursor was verified with synthetic pointer events and computed styles, not a
  recorded human session.
