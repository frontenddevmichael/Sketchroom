# Stack and libraries

Rule: pin exact versions at install, check each library's changelog for your React 19 / Vite version, and log each addition in `docs/DEPENDENCIES.md`. "V" = verified against official docs/npm during planning; "check" = confirm at install.

## Core
| Need | Choice | Notes |
|---|---|---|
| App | React 19, Vite, TypeScript strict, React Router | apps/app |
| Landing | Astro + React islands | apps/site; keeps Excalidraw out of the landing bundle, best LCP/SEO |
| Workspace | pnpm workspaces | apps/*, packages/* |
| Backend | Convex + Convex Auth | read `convex/_generated/ai/guidelines.md` |
| Convex components (V) | `@convex-dev/rate-limiter` (0.2/0.3 line), `@convex-dev/presence` (0.4.0), `@convex-dev/crons`, `@convex-dev/resend`, `@convex-dev/workpool` | official list at convex.dev/components; each has a SKILL.md next to its page that you should read |
| Validation | zod | shared client/server schemas in packages/spec |
| State | zustand for local UI state | Convex hooks for server state; no TanStack Query |
| Styling | CSS Modules + `tokens.css` custom properties | no Tailwind, so the system stays controlled |

## Canvas
`@excalidraw/excalidraw` 0.18.x (V: MIT, embeddable React component).
Verified props/APIs: `excalidrawAPI` callback, `updateScene` with `captureUpdate`, `onChange`, `onPointerUpdate`, `collaborators` (Map), `UIOptions`, `theme` (host-controlled), `viewModeEnabled`, `zenModeEnabled`, `gridModeEnabled`, per-element `customData` (Record<string, any>). It ships NO collaboration (V); we build sync on Convex. 0.18 needs its `excalidraw-assets` folder served by your app (V): self-host it, set the asset path, update CSP.
Spikes to run in B2: React 19 compatibility; roughness 0 as the default for new elements; hiding default UI to use our own dock and panels; whether `reconcileElements` is exported; bundle size and lazy loading (must not load on the landing route or dashboard).
Excalidraw is MIT: include its notice on an Open Source page; do not imply affiliation.

## UI primitives
Radix UI primitives (Dialog, Popover, DropdownMenu, Tooltip, Tabs, Accordion, Switch, Checkbox, Select, ScrollArea) re-skinned with our CSS; `sonner` for toasts (re-skinned); `cmdk` only if a command palette is added (P2). No component kit with its own theme.

## Icons
`lucide-react` at `strokeWidth={1.5}`, sizes 16/18/20/24 (check: brand icons were removed from recent Lucide, so GitHub/Google logos come from `simple-icons` SVG paths, inlined). Custom icons (hand-drawn SVG on a 24px grid, 1.5 stroke, round caps) only for: commit, proposed, collaborator dot, signal arcs, logo mark. Do not mix a second icon set. Full mapping in `03-UI-SPEC.md`.

## Motion (scope is defined here; do not exceed it)
| Library | Used for | Not for |
|---|---|---|
| `gsap` (V: all plugins free) with ScrollTrigger, SplitText | landing only: hero reveal, letter-by-letter section headlines, fragment float, numbered column reveals, ink-section transition | product UI |
| `lenis` | landing smooth scroll, synced to ScrollTrigger | product UI |
| `motion` (the framer-motion successor; `motion/react`) | product UI: panel enter/exit, collaborator pill, toasts, layout shifts, commit moment | landing scroll effects |
| custom canvas 2D | PixelField (landing hero) | anything else |
Budgets: landing JS for motion under 60 KB gzip excluding Lenis/GSAP core justification; all motion off under reduced motion; no scroll-jacking; 60 fps on a mid-range Android phone.

## Charts
One small custom SVG line chart component (solid = actual, dashed = projected) to keep the dashed/solid grammar exact. Fall back to `visx` only if a second chart type is needed.

## Fonts
`@fontsource-variable/geist` and `@fontsource-variable/geist-mono`, self-hosted, `font-display: swap`, preloaded for the headline weight on the landing page. License: SIL OFL.

## Markdown and export
`react-markdown` + `remark-gfm` for the Spec panel; `jszip` for the spec-pack download; Excalidraw's export utilities for PNG/SVG; `shiki` lazy-loaded only if code blocks need highlighting.

## Quality
`vitest`, `convex-test`, `@playwright/test`, `@axe-core/playwright`, `eslint` + `typescript-eslint`, `prettier`, `knip` (dead code), `vite-bundle-visualizer`, `lefthook` (local pre-commit since there is no remote CI), `@sentry/react`.

## Payments (V)
Paystack REST API (initialize, verify) with webhook verification via HMAC-SHA512 of the raw body; use `fetch` from Convex actions, no heavy SDK.

## Email
Resend via the Convex component. Templates are plain, monochrome HTML: verification code, invite, receipt, low credits.

## Explicitly rejected
Tailwind/shadcn themes, Three.js/R3F, Lottie, any second icon set, tldraw (license), Redux, Socket.IO/Firebase (Excalidraw's own collab stack), serif display fonts, photography libraries.
