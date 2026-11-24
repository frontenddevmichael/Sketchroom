# Canvas properties, cursor and companion evidence

Captured 2026-11-23 against `pnpm dev` (`http://127.0.0.1:5173`) with the signed-in
test account `owner@sketchroom.test`. Regenerate with
`node scripts/auth-canvas-evidence.mjs`.

## Auth (`/signin`)

- `auth-{375,768,1280,1920}-{light,dark}.png`: the two-plane sheet, companion alone
  on the ink stage, form on the panel. Under 60rem the stage becomes a band.
- `auth-password-1280.png`: password field focused; the library's `sleeping`
  state closes the eyes.

## Room (`/room/web-app`)

- `room-{1920-light,1280-dark,768-light}.png`: right properties rail, spec behind
  the header button, dock centred in the canvas. At 768 the rail and dock are
  hidden (existing under-48rem rule).
- `cursor-1280.png`: one cursor — the drawn arrow with the `YOU` tag; the engine's
  native cursor is `none` (probed via `getComputedStyle`).
- `sticky-1280.png`: sticky paper with default Butter fill, changed to Sage from
  the rail (`rgb(217, 228, 213)` measured).
- `trail-1280.png`: trail mode on, ink trail visible (1556 non-transparent pixels
  on the overlay canvas) and the dock tile pressed.
- `spec-1280.png`: the Spec panel opening beside the rail, not on top of it.
- The rail's controls are fluid: radius/border/opacity/size/weight sliders with a
  typed number field, a shadow switch, colour swatches and hex inputs; cards carry
  their edge as a box shadow (border default is 0).

## Limits

- Sticky and trail changes were exercised through the real UI; the room still runs
  on the local template scene, so nothing here proves server persistence.
- The rail is desktop-only; phones get the canvas without properties.
- No reduced-motion capture was taken for the avatar: `grokbot-web` is constructed
  with its default `respectReducedMotion: true`, which stops auto-blink and
  expression drift and makes morphs land instantly.
