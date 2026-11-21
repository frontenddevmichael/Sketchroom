# Product charter

## Idea
Plan before you build. Sketchroom is a live canvas where teams draw systems as typed blocks, an AI collaborator proposes in dashed lines, and the committed plan compiles into agent-ready specs. Tagline: "Draw the plan before you build the product."

## User and job
Developers, designers and small product teams who build with coding agents. Job: turn a fuzzy idea into a shared, precise plan, then into a spec an agent can execute, without leaving one tool.

## Differentiator
Typed structure + visible AI proposals (dashed to solid) + deterministic spec export. Not a blank whiteboard. Core value must work with the AI off.

## Scope: priorities
P0 (ship first): auth; rooms; invite and roles; Excalidraw canvas with realtime sync and presence; typed blocks and connectors; requirement notes; Spec panel and export (no AI); dashboard; credits ledger; Paystack credit packs; AI collaborator with Build from prompt; landing site; legal pages; settings; empty/error states.
P1: Write build prompt; Review plan; comments; version history and restore; templates (starter rooms); follow mode; thumbnails; Hide AI setting; email notifications.
P2: public read-only links; MCP server exposing a room's committed spec to coding agents; GitHub export; teams billing; image uploads; multi-language.
Out of scope v1: voice, 3D/animated avatars, mobile editing (mobile = view, comment, accept/reject), integrations, subscriptions.

## Credits model
One credit pool per user. Costs per action and pack prices are config (`config/pricing.ts`), owner-set, never hardcoded in UI. Each AI action shows its cost before running. Server reserves credits before the provider call, settles after, refunds on failure. A free allowance exists; default mechanism: signup grant plus monthly top-up to a floor (no expiry bookkeeping). Canvas features are never metered by credits.

## Principles
Works without AI. Privacy by default (rooms private to members). Honest numbers only. Quiet, precise, monochrome. Everything reversible (undo, history, restore).

## Success criteria (v1)
A new user signs up, creates a room from a template, draws typed blocks with a collaborator live, runs one AI proposal, commits it, exports a spec, and buys credits via Paystack test mode, all without a bug, on mid-range hardware.

## Open owner decisions
Credit costs, pack prices and currency (NGN first, USD?); free-tier room/member limits; analytics choice; claim wording about AI data use (verify provider terms first); domain and sender email.
