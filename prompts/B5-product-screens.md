# B5 — Product screens

Read AGENTS.md, docs/03 (sections 1-4.2 to 4.8, 4.10, 4.11), design/SKILL.md, refs 04, 05, 06, 09. All screens built from `packages/ui` primitives, rebuilt, no patching.
Goal: every non-landing screen, all states.

Tasks
1. Auth and onboarding (4.2, 4.3). 2. Dashboard (4.4): sidebar, stat cards, usage chart (solid actual, dashed projected), room grid/table, thumbnails (generate SVG thumbnail on room save, throttled), empty state with templates. 3. Share dialog, member management, invite accept (4.5, 4.8). 4. History panel with restore (P1): list, preview, restore with pre-restore snapshot. 5. Comments (P1). 6. Settings (4.7) including Hide AI, data export, account deletion with typed confirmation. 7. System states (4.10) and email templates (4.11).
Also: loading skeletons (hairline wireframes) for each screen; offline banner; toasts; keyboard focus order.
Acceptance: Playwright flows (sign up, template room, invite, role change, restore, delete account); visual baselines for every screen x theme x breakpoint; axe clean; screenshots next to refs in `docs/evidence/B5/`; copy follows voice rules; no placeholder text.
Self-audit: list every screen where you used an old pattern or a shortcut and rebuild it.
