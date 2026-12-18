# Dependencies

Every addition needs one line here: name, pinned version (the lockfile is the pin), why, size impact. Anything not listed here does not get installed.

## Runtime: app

| Package | Version | Why | Size (gzip, approx.) |
| --- | --- | --- | --- |
| react / react-dom | 19.2.0 | UI runtime, required by the stack doc | 45 kB |
| react-router-dom | 7.9.5 | Routes for the app shell and room URLs | 12 kB |
| @radix-ui/react-dialog | 1.1.15 | Accessible dialog/sheet for share, restore, delete | 9 kB |
| @radix-ui/react-tooltip | 1.2.8 | Tooltips on canvas chrome and icons | 5 kB |
| @radix-ui/react-tabs | 1.1.13 | Spec panel and settings tabs | 3 kB |
| @radix-ui/react-switch | 1.2.6 | Hide AI, appearance, notification toggles | 2 kB |
| @radix-ui/react-checkbox | 1.3.3 | Task checklist and consent rows | 2 kB |
| lucide-react | 0.553.0 | The only icon set (tree-shaken; 1.5 stroke) | ~1 kB per icon |
| sonner | 2.0.7 | Toasts, re-skinned to our tokens | 5 kB |
| convex | 1.51.0 | `ConvexReactClient` and the query/mutation hooks in the app; auth and sync need it | ~22 kB |
| @convex-dev/auth | 0.0.98 | Email + password sessions, JWT access tokens against the deployment, tables in our own schema. Pinned to the v0.0 line deliberately: v2's email-password method requires a Resend sender and a separate users table, while this schema already keys everything on `identity.subject`; v2 is the upgrade once Resend exists | ~14 kB server, ~9 kB client |
| zod | 4.1.12 | Shared structure schema for client, backend and compiler | 13 kB |
| @excalidraw/excalidraw | 0.18.0 | Canvas engine for the room; lazy-loaded, never on the dashboard or landing bundle. Self-hosted assets add 15 MB of static files under `apps/app/public/excalidraw-assets/` (13 MB CJK fallback font) | 373 kB gzip in its own chunk |
| ogl | 1.0.11 | WebGL2 primitives (`Renderer`, `Program`, `Mesh`, `RenderTarget`) for the `MicroSlats` account backdrop; loaded only on `/signin` | ~20 kB gzip tree-shaken (70 kB gzip for the whole library) |

## Runtime: backend

| Package | Version | Why | Size |
| --- | --- | --- | --- |
| convex | 1.51.0 | Backend functions, schema, crons and deploy tooling; the only server runtime in the stack doc | server-side only |
| @convex-dev/rate-limiter | 0.4.3 | Official rate limiter component for room creation, invites, comments, snapshots, element pushes and AI runs; fails closed | server-side component |

## Runtime: packages

| Package | Version | Why | Size |
| --- | --- | --- | --- |
| @fontsource-variable/geist | 5.2.8 | Self-hosted Geist, no third-party font request, OFL | 30–60 kB per subset used |
| @fontsource-variable/geist-mono | 5.2.7 | Self-hosted Geist Mono for eyebrows, tags, counts | 20–40 kB |
| @fontsource-variable/inter | 5.3.2 | Self-hosted Inter for the account sheet, matching the owner's landing reference; only `/signin` sets `--font-auth`, so other routes keep Geist | 40–60 kB per subset used |
| @fontsource-variable/work-sans | 5.3.1 | Self-hosted Work Sans, the Figma landing page's typeface (variable weight axis; only `.site` sets `--site-font`, the app keeps Geist) | 30–50 kB latin subset used |

## Runtime: site

| Package | Version | Why | Size (gzip, approx.) |
| --- | --- | --- | --- |
| astro | 7.5.2 | Static marketing site (`apps/site`): file-based pages, zero client framework; the live canvas is an iframe to the app's `/app/embed.html` entry, so Excalidraw never enters this bundle | build tool; no client runtime beyond small typed modules |
| lenis | 1.3.31 | Smooth wheel and anchor scrolling on the landing page only (`apps/site`); never initialised (and torn down if the preference flips) under `prefers-reduced-motion`, paused while the jump-to panel is open | ~15 kB gzip |
| three | 0.187.0 | The interactive WebGL cube mark in the landing closing section, adapted from the owner's CubeLogo3D: orthographic camera on the logo angle, thin line cube with depth-only body, dashed edge, dot, drag-to-rotate | ~170 kB gzip tree-shaken, loaded only on the landing page |
| @astrojs/check | 0.9.12 | `astro check` for the site typecheck gate (dev only) | n/a |
| @types/three | 0.187.0 | Type declarations for three (dev only) | n/a |
| typescript | 5.9.3 | Strict types, one version across the workspace (dev) | n/a |

## Build and quality

| Package | Version | Why |
| --- | --- | --- |
| vite | 7.2.2 | App bundler per stack doc |
| @vitejs/plugin-react | 5.1.0 | React fast refresh and JSX transform |
| typescript | 5.9.3 | Strict types, one version across the workspace |
| vitest | 4.0.8 | Unit and golden tests; runs the spec compiler suite |
| eslint / typescript-eslint | 9.39.1 / 8.46.4 | Flat lint config, no second formatter |
| prettier | 3.6.2 | Formatting; ESLint handles correctness only |
| lefthook | 2.0.4 | Local pre-commit gate (no remote CI yet) |
| @types/react, @types/react-dom, @types/node | 19.2.2, 19.2.2, 24.10.1 | Types |
| playwright-core | 1.56.1 | Drives the system Chromium for evidence screenshots and axe runs without downloading browsers |
| axe-core | 4.11.0 | WCAG 2.2 AA checks injected into the page; used by `pnpm a11y` |
| convex-test | 0.0.73 | Runs Convex functions against an in-memory database for the authz, invite, ledger and cascade tests | dev only |

## Deliberately not installed yet

The presence component, Resend, Paystack and the AI provider arrive with the credentials that make them usable and get their line here first. OAuth (GitHub, Google) is part of the auth library already installed but stays switched off until its client ids exist.

## Explicitly rejected

Tailwind, shadcn themes, tldraw, React Three Fiber, Lottie, a second icon set, Redux, TanStack Query, Socket.IO/Firebase. (Three.js itself is allowed on the landing page only, for the owner-supplied cube component.)
