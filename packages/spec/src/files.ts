import { slug } from "./compile";
import { toMarkdown } from "./markdown";
import type { Spec, SpecComponent, SpecMeta } from "./types";

const KIND_LABEL: Record<string, string> = {
  service: "Service",
  database: "Database",
  screen: "Screen",
  api: "API",
  queue: "Queue",
  external: "External",
};

function componentFile(component: SpecComponent, spec: Spec): string {
  const lines: string[] = [];
  lines.push(`# ${component.name}`, "");
  lines.push(`Type: ${KIND_LABEL[component.type] ?? component.type}`, "");
  lines.push(`Responsibility: ${component.responsibility ?? "Not written down on the canvas."}`, "");
  if (component.notes) lines.push(`Notes: ${component.notes}`, "");
  if (component.owner) lines.push(`Owner: ${component.owner}`, "");
  if (component.links.length) lines.push(`Links: ${component.links.join(", ")}`, "");

  const inbound = spec.connections.filter((connection) => connection.to === component.id);
  const outbound = spec.connections.filter((connection) => connection.from === component.id);
  lines.push("## Inbound", "");
  if (inbound.length === 0) lines.push("_Nothing calls this yet._", "");
  for (const connection of inbound) {
    lines.push(`- ${connection.fromName} ${connection.rel} this`);
  }
  if (inbound.length) lines.push("");
  lines.push("## Outbound", "");
  if (outbound.length === 0) lines.push("_This does not call anything yet._", "");
  for (const connection of outbound) {
    lines.push(`- this ${connection.rel} ${connection.toName}`);
  }
  if (outbound.length) lines.push("");

  const related = spec.requirements;
  if (related.length) {
    lines.push("## Requirements that touch the whole plan", "");
    for (const requirement of related) lines.push(`- ${requirement.text}`);
    lines.push("");
  }
  return lines.join("\n").trimEnd() + "\n";
}

export function toFiles(spec: Spec, meta: SpecMeta): Record<string, string> {
  const files: Record<string, string> = {};
  const specMarkdown = toMarkdown(spec, meta);

  const instructions: string[] = [];
  instructions.push(`# Build instructions: ${meta.roomName}`, "");
  instructions.push(
    "This plan was compiled from a Sketchroom canvas. Every item here was committed by a person;",
    "dashed proposals were left out deliberately.",
    "",
    "## How to use it",
    "",
    "1. Read `SPEC.md` for structure and `TASKS.md` for build order.",
    "2. Build the data layer before the services that read it.",
    "3. Do not invent components, endpoints or screens that are not in this spec.",
    "4. Where the spec is silent, stop and ask rather than guessing.",
    "",
    "## Structure",
    "",
  );
  if (spec.components.length === 0) {
    instructions.push("The canvas has no committed components, so there is nothing to build yet.", "");
  }
  for (const component of spec.components) {
    instructions.push(
      `- **${component.name}** (${KIND_LABEL[component.type] ?? component.type}): ${
        component.responsibility ?? "responsibility not written down"
      }`,
    );
  }
  instructions.push("");
  if (spec.connections.length) {
    instructions.push("## Connections", "");
    for (const connection of spec.connections) {
      instructions.push(`- ${connection.fromName} ${connection.rel} ${connection.toName}`);
    }
    instructions.push("");
  }
  if (spec.requirements.length) {
    instructions.push("## Requirements", "");
    for (const requirement of spec.requirements) instructions.push(`- ${requirement.text}`);
    instructions.push("");
  }
  if (spec.warnings.length) {
    instructions.push("## Unknowns to resolve before or while building", "");
    for (const warning of spec.warnings) instructions.push(`- ${warning.message}`);
    instructions.push("");
  }
  instructions.push(
    "## Constraints",
    "",
    "- Keep names as written here; they are the vocabulary of the plan.",
    "- If a change alters the structure, update the spec rather than diverging from it.",
    "",
  );

  files["00-AGENT-INSTRUCTIONS.md"] = instructions.join("\n").trimEnd() + "\n";
  files["SPEC.md"] = specMarkdown;

  const taskLines = ["# Tasks", "", "In order.", ""];
  for (const task of spec.tasks) {
    taskLines.push(`- [ ] ${task.id} ${task.title}${task.detail ? ` — ${task.detail}` : ""}`);
  }
  taskLines.push("");
  files["TASKS.md"] = taskLines.join("\n").trimEnd() + "\n";

  const used = new Set<string>();
  for (const component of spec.components) {
    const base = slug(component.name) || "component";
    const name = used.has(base) ? `${base}-${component.id.slice(0, 6)}` : base;
    used.add(name);
    files[`components/${name}.md`] = componentFile(component, spec);
  }

  return files;
}
