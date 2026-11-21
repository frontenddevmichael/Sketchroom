# B3 — Typed blocks, connectors, tools, spec compiler

Read AGENTS.md, docs/04 (sections 3-5, 7, 10), docs/01 sections 6, 7; refs 04, 05; design/SKILL.md.
Goal: the canvas becomes a planner. Entirely AI-free.

Tasks
1. `packages/spec`: zod schema for `customData.sr`; `compile`, `toMarkdown`, `toFiles`; warnings; fixtures (3 rooms: tiny, SaaS, messy) and golden-file tests; 100% of branches in the compiler covered.
2. Block palette (B), typed block nodes (types, glyphs, name inline edit, properties popover), snap grid; typed connectors with relationship picker, midpoint pill label, ring terminals, hover tooltip, dashed until committed; requirement notes; frames; wireframe kit; all as our own UI over Excalidraw.
3. Commit action (selection bar, C key): promotes dashed items to solid with the commit moment animation; Draft toggle (off by default).
4. Spec panel (right glass sheet): tabs, live compile from committed canvas (debounced), proposed items shown grey with dashed marker, task checklist (stored in a `specTasks` table or in element customData; choose and document), full-screen expand, Export (Markdown pack zip, PNG, SVG).
5. Dock with all tools, More menu, keyboard shortcuts (docs/04 section 10), shortcut sheet.
6. Templates: 3 seeded rooms as element fixtures, used by onboarding and "New room".
Acceptance: a human can plan a small SaaS entirely by hand, export the spec, and the Markdown matches the golden output; with AI disabled nothing errors; keyboard-only path works; screenshots light/dark in `docs/evidence/B3/`; axe clean.
Think beyond the list: what would make the exported spec genuinely useful to a coding agent? Improve the format (clear headings, ordered tasks, explicit unknowns) and document it in `docs/SPEC-FORMAT.md`.
