---
name: sketchroom-blueprint
description: Visual language for Sketchroom (landing site and product). Monochrome ink on warm paper, typography-led, hairline structure, dashed-vs-solid state grammar. Use for ANY UI, illustration, motion or copy work.
---

# Sketchroom Blueprint v2

Source of truth is the reference set in `/design/refs`: files 04-13 define the language; 01-03 (isometric) are SPOT ILLUSTRATION ONLY. Open the relevant refs before each task. Never copy a reference; extract its rules.

## The one idea
**Line weight is state.** dashed 1px = proposed (AI, ghost, draft). solid 1.25px = committed. solid black fill = decided/selected. Concentric arcs ")))" or an orbit arc with a dot = someone/something is live. Seen in ref 09 (dashed vs solid chart line) and 11 (orbit arcs, filled first timeline dot). Every chart, connector, loader, empty state and hover obeys it. Decoration that does not express state is deleted.

## Language, by source
- **Ground and surfaces:** warm paper `--paper`, `--surface` cards at 12px radius with a 1px hairline, `--tile` for icon tiles and table row pills. Sidebars sit on a slightly darker grey (ref 09). No gradients, no colour, no photography of people, no emoji.
- **Type does the work (refs 07, 11, 12, 13):** marketing headlines Geist 400, 80-96px, tracking -0.04em, 2-3 lines, sentence case. Product headings 500. Eyebrows: Geist Mono, 11px, uppercase, tracking .12em, preceded by a number (`001`, `/ 01`). No serif.
- **Hairline structure (ref 12):** 1px vertical dividers between columns, `001` numbering, thin 1.25px line icons (isometric outline icons allowed), tiny labels. Sections are full-bleed with hairline rules; content in a `--col` column.
- **Process timeline (ref 11):** a hairline with numbered dots; the first dot filled, the rest hollow. In product copy this maps to proposed to committed.
- **Light/dark rhythm (refs 08, 13):** landing alternates paper, ink (`data-surface="ink"`), paper. The ink section uses a bento of big-radius (`--r-bento`) white tiles with "+" crosshair markers (ref 08).
- **Pixel ink field (ref 07):** the hero background is a grid of cells over paper; as the cursor moves, cells "ink" black with tiny binary digits, then slowly fade back to paper. Metaphor: dashed to solid. Canvas-rendered, 60fps, static ink pattern for reduced motion/touch, never blocks text.
- **Depth (ref 05):** product fragments float, tilt slightly in perspective and fade/blur toward the edges. Use real UI fragments (blocks, dashed connectors with midpoint pill labels, the AI cursor), never fake screenshots.
- **Scroll reveal (ref 13):** section headlines reveal letter by letter on scroll once. Nothing else scroll-scrubs except the hero fragments.

## Product UI patterns (refs 04, 05, 06, 09)
- Canvas ground: `--paper` with `--dot` grid. Left outliner or icon rail; floating bottom toolbar pill with zoom % (06); vertical floating zoom column (04); floating layers/spec panel (06).
- Connectors: orthogonal or curved, 1.25px, ring terminals at ends, midpoint pill label with a "..." handle (04, 05). Dashed until both ends and type are committed. Black tooltip on a connection hover (04).
- Context menus and popovers: solid surface, hairline, 8px radius, icon plus label.
- Dashboard (09): grey sidebar with workspace switcher, search with `/` hint, white 12px cards, black pill primary buttons, stat cards with ghost icon in the right half, grey pill table rows, usage chart with dashed vs solid lines, upgrade card.
- Glass (in-room chrome only, see Glass section) shows content through it, like the layers panel in ref 06.

## Illustration (spot use only)
Isometric line scenes (see `ILLUSTRATION-SYSTEM.md`) are limited to: logo mark, empty/error states, 2-3 feature spot illustrations, OG image. The landing hero is typography plus the pixel field plus real canvas fragments, not an illustration.

## Motion
Commit moment (dashed settles to solid with a one-frame offset) is the signature. 160ms ease-out hovers, 280ms panels, 700ms reveals. GSAP (all plugins free) for reveal/hero/draw-in, framer-motion for product layout. Reduced motion: final states only.

## Voice
Plain, technical, a little dry. Drafting verbs: sketch, propose, commit, revise, restore. No "supercharge", "magic", "seamless", exclamation marks, emoji. Real numbers only; remove any invented stat.

## Anti-patterns
Emoji, stickers, photos of people, serif display type, pastel or any hue except `--danger`, gradient text, glass outside in-room chrome, hero illustration cliches (stock 3D, blob people), centered-stack hero with 3 feature cards, shadows beyond `--shadow-sheet` (except `--shadow-float` on in-room glass).

## Rebuild, never patch
No old class, token, wrapper or override survives next to new work. Touching a component means rebuilding it from `src/ui` primitives and deleting the old one in the same commit.

## Definition of done
1. Screenshots at 375/768/1280/1920, light and dark, beside the matching refs.
2. Zero hardcoded colour/px outside `tokens.css`; no legacy tokens.
3. Strokes use `vector-effect: non-scaling-stroke`.
4. axe: 0 serious/critical; focus ring 2px ink + 2px paper offset; tap targets >= 44px.
5. Reduced motion and reduced transparency verified. Landing LCP < 2.5s on throttled mobile.

## Glass (room only)
Monochrome glass on floating canvas chrome only: `--glass-fill`, `--glass-blur`, `--glass-border`, `--shadow-float`. Max three glass surfaces visible; never animate blur; never glass on glass; solid fallback for reduced transparency. Dashboard, auth, settings, modals and marketing stay solid.

## Logo
Assets in `/design/logo/`. Mark = isometric cube, left vertical edge dashed, solid terminal dot. Primary wordmark = `wordmark.svg`: Geist 500 lowercase with the FIRST `o` of "room" replaced by the mark (dashed left edge). `wordmark-plain.svg` is the fallback below 100px wide. Wordmark embeds mark.svg markup byte-for-byte (scaled uniformly only). Favicon is NOT yet final: needs a designer-made solid simplified cube. Favicon is the solid simplified cube (dash fails at 16px). Never recolor, outline, add effects, or animate except the commit moment (dashed edge solidifies).

