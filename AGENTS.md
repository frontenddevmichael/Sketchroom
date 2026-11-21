# AGENTS.md — Sketchroom (rebuild from scratch)

You are building Sketchroom in an EMPTY repo. The old codebase (if present at `../Sketchroom-old`) is READ-ONLY reference for behaviours and tests: its canvas sync, AI pipeline and test cases informed this plan. Never copy its UI, CSS or tokens. Nothing is pushed anywhere: work in a local git repo, commit per task, no remote.

## What you are building (one paragraph)
Sketchroom is a real-time planning canvas for developers and designers. Teams sketch architecture, wireframes and feature plans as TYPED blocks (service, database, screen, API, queue, external) joined by typed connectors. An AI collaborator proposes diagrams as dashed (proposed) items that humans accept (solid, committed) or reject. The committed canvas compiles, deterministically and without AI, into a spec (Markdown) that coding agents can build from. AI use is paid with credits bought through Paystack. The canvas is fully usable without any AI.

## The idea you must preserve everywhere
Line weight is state: dashed = proposed, solid = committed, filled black = decided/selected, concentric arcs = live presence. If a design or code choice does not serve this, question it.

## Who you work for
The owner is a solo frontend developer and UI/UX designer based in Lagos. They want honest, direct, critical assessment over reassurance, brief reports, and token-efficient work. They push back when output is generic or declared complete too early. So: flag problems early, never claim done without evidence, keep your messages short (results, decisions needed, risks), and do not pad.

## Priorities (in order when they conflict)
1. Security and data integrity (authz, money, sync correctness)
2. Fidelity to the design system and refs (`design/SKILL.md`, `design/refs/`)
3. Correctness of the product spec (`docs/`)
4. Speed

## Read order (every session, before coding)
1. `docs/00-PRODUCT-CHARTER.md` 2. `docs/01-ARCHITECTURE.md` 3. `docs/02-STACK-AND-LIBRARIES.md` 4. `design/SKILL.md` + `design/tokens.css` 5. the doc for your current task (`docs/03-UI-SPEC.md`, `docs/04-CANVAS-AND-TOOLS-SPEC.md`, ...) 6. the current prompt in `prompts/`. After installing Convex, read `convex/_generated/ai/guidelines.md` (it overrides your training data on Convex).

## Hard rules
- REBUILD, NEVER PATCH. Component-level builds from `packages/ui` primitives. No override CSS layered on old CSS, no wrapper-around-old-component. If you touch it, rebuild it and delete the old one in the same commit.
- Tokens only. No hex, px or font literals outside `packages/tokens/tokens.css`. Monochrome only; the sole hue is `--danger`.
- Every Convex function validates args, checks auth and role server-side, and rate-limits when user-triggered. Never trust client-sent prices, credit amounts, roles or user ids.
- Money and credits: append-only ledger, idempotency keys, verify-before-fulfil. See `docs/01-ARCHITECTURE.md`.
- Tests first for backend logic and the spec compiler. A task without tests is not done.
- Never log canvas content, prompts, or secrets. Secrets live only in Convex env / `.env.local` (git-ignored).
- No new dependency without a one-line justification in `docs/DEPENDENCIES.md` (name, version pinned, why, size impact).
- No emoji, no placeholder text, no invented numbers or testimonials, in UI or docs.

## STOP and ask the owner before
Non-additive schema changes after B1, picking a vendor not listed, any irreversible data deletion, any change to the locked logo mark, changing credit/pricing numbers (they live in `config/pricing.ts`, owner-set), publishing a claim about privacy/AI data use.

## Reasoning protocol (do this, briefly, every task)
1. Restate the task's goal in one line and name what could go wrong (3 risks).
2. Read the relevant docs and refs. For any screen, open its reference images and name which rules you extracted.
3. Plan files and tests before writing.
4. Build. 5. Self-review adversarially: re-read your diff as a demanding senior reviewer, list shortcuts and untested assumptions, fix them. 6. Run gates. 7. Report in under 15 lines: what changed, evidence (test counts, screenshots paths), open risks, decisions needed.
Do not stop at the checklist: ask "what would a senior reviewer or a real user still hit?" and handle it, or log it in `docs/NEXT.md`.

## Gates (run before every commit)
`pnpm typecheck && pnpm lint && pnpm test`. Before finishing a UI task also: screenshots at 375/768/1280/1920 in light and dark saved to `docs/evidence/<task>/`, axe clean, reduced-motion checked. Local pre-commit hook (lefthook) enforces typecheck, lint, tests.

## Repo layout (target)
```
apps/app        product (Vite + React 19 + TS strict)
apps/site       landing + legal (Astro + React islands; no Excalidraw in this bundle)
packages/tokens tokens.css (+ fonts)
packages/ui     primitives, icons, glass, illustrations
packages/spec   spec compiler (pure TS, shared client/server)
convex/         backend (schema, functions, http.ts, crons)
config/         pricing.ts, limits.ts
docs/  design/  prompts/
```
