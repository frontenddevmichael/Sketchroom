# Spec format contract

`@sketchroom/spec` is the deterministic half of the product: the canvas compiles to a spec with no AI call, no network and no clock. The same input always produces byte-identical output.

## Input

`compile(elements: SrElement[])` reads the `customData.sr` payload of Excalidraw elements, validated by `srSchema` (zod):

```
sr = { v: 1, kind: "block"|"connector"|"note"|"frame", type?, name?, responsibility?,
       notes?, owner?, links?, status: "committed"|"proposed", proposalId?, rel? }
```

- A `block` requires `type`; a `connector` requires `rel`; a `proposed` item requires `proposalId`.
- Deleted elements (`isDeleted`) never reach the spec.
- Connector ends come from `startBinding.elementId` / `endBinding.elementId` (or `start`/`end` in fixtures).

## Rules

1. Only `committed` items are structure. Proposed items are listed under "Proposed, not committed" and explicitly marked do-not-build.
2. Output is sorted: components by name then id; connections by from/to/rel/id; requirements by text; tasks by build rank then name.
3. Tasks are derived, not stored. Order: database, api, service, queue, external, screen, then requirement notes. Ids are `T-001…`.
4. Warnings are data, not errors: duplicate names, unnamed blocks, connectors with unknown ends, orphan blocks (only when the room has more than one component), empty notes, invalid metadata. They become "Open questions" in the export and "Unknowns to resolve" in the agent instructions.
5. No AI, no timestamps, no locale-dependent formatting beyond `localeCompare` ordering.

## Output files (`toFiles`)

| Path | Purpose |
| --- | --- |
| `00-AGENT-INSTRUCTIONS.md` | What to build, in what order, and the constraints: do not invent structure, stop where the spec is silent |
| `SPEC.md` | The full readable plan: components, connections table, screens, requirements, tasks, proposals, open questions |
| `TASKS.md` | Ordered checklist, safe to hand to an agent |
| `components/<slug>.md` | One file per committed component with inbound/outbound relationships |

Slugs are unique; a duplicate name gets the element id suffix.

## Task state (decision)

Task checkboxes are **not** persisted in Convex in v1. Tasks are derived from the canvas, so the canvas is the only source of truth and a task cannot drift from the block it came from. If users need shared check-off state later, it goes in a `specTasks` table keyed by `(roomId, elementId, ordinal)` and never in `customData`, because `customData` is element payload that sync treats as canvas content.

## Why it is written this way

A coding agent reads order and prohibitions better than prose. The instruction file therefore leads with the build order and states the two rules that prevent the most damage: do not invent components, and stop where the plan is silent. Every unknown from the compiler appears in both files so a human sees the same gaps the agent will.
