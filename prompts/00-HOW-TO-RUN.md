# How to run the build

1. Create an empty folder, `git init`, copy this pack's contents in (AGENTS.md at the root, `docs/`, `design/`, `prompts/`). Keep the old repo (if any) beside it as `../Sketchroom-old`, read-only.
2. Run one prompt per agent session, in order: B0, B1, B2, B3, B4, B5, B6, B7. Each ends with gates and a short report. Commit between sessions. Do not skip B2's spike: if Excalidraw cannot meet the look or sync bar, STOP and decide on the engine before anything else is built on it.
3. Paste the prompt file as the task and tell the agent: "Read AGENTS.md first." The AGENTS.md reading order and reasoning protocol do the rest.
4. After each session, review the report against the acceptance list in the prompt. If the agent patched instead of rebuilding, or claims completion without evidence (screenshots, test output), send it back.
5. Owner decisions that block work are listed in `docs/06-GAPS-AND-DECISIONS.md`: credit costs/prices, free-tier limits, analytics, provider data-use claims, sender domain. The agent will stop and ask.
6. Order logic: B1 (backend) before UI so the UI is built against real functions; B2 early because the canvas decides everything else; B6 (landing) after the product exists so it shows real fragments.
