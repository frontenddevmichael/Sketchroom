# B7 — Hardening and release readiness

Read AGENTS.md, docs/01 sections 13-16, docs/05, docs/06.
Goal: evidence that it is production grade. Do not claim done without it.

Tasks and evidence (each in `docs/PROD-AUDIT.md`)
1. Authz re-audit of every Convex function (table, tests). 2. Security: CSP strict and clean on every route, headers, dependency audit, secret scan, invite and auth abuse tests, prompt-injection fixtures. 3. Money: full ledger and Paystack suite re-run, reconciliation script comparing `payments` vs `creditLedger`. 4. Sync: load test 20 clients x 5 minutes, report divergence (must be zero), function-call volume and cost projection. 5. Performance budgets (docs/06). 6. Accessibility: axe on every screen, keyboard-only walkthrough, screen-reader spot check of Spec panel. 7. Cross-browser: Chromium, WebKit, Firefox; real mobile viewport view-mode tests. 8. Data: export and account deletion verified end to end. 9. Observability and RUNBOOK (rotation, backup/restore drill, incident steps). 10. Legal pages present, reviewed-by-lawyer checkbox left unticked for the owner. 11. Copy read-through for voice rules and invented claims. 12. Final fidelity sweep against design/refs and SKILL.md definition of done.
Then write `docs/NEXT.md`: what a genuinely excellent product would still be missing (MCP server, GitHub export, public links, templates marketplace).
If any item reveals a rebuild bigger than a small fix, stop and report. Nothing is pushed; the owner decides when a remote exists.
