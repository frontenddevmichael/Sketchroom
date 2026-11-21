import type { Spec, SpecMeta } from "./types";

const KIND_LABEL: Record<string, string> = {
  service: "Service",
  database: "Database",
  screen: "Screen",
  api: "API",
  queue: "Queue",
  external: "External",
};

function cell(value: string) {
  return value.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

export function toMarkdown(spec: Spec, meta: SpecMeta): string {
  const lines: string[] = [];
  lines.push(`# ${meta.roomName}`, "");
  lines.push(
    "Compiled from the committed canvas. Only committed items are part of the plan;",
    "dashed items are proposals and are listed at the end without being buildable.",
    "",
  );
  lines.push(
    `- ${plural(spec.components.length, "component", "components")}`,
    `- ${plural(spec.connections.length, "connection", "connections")}`,
    `- ${plural(spec.screens.length, "screen", "screens")}`,
    `- ${plural(spec.requirements.length, "requirement", "requirements")}`,
    "",
  );

  lines.push("## Components", "");
  if (spec.components.length === 0) {
    lines.push("_No committed components._", "");
  }
  for (const component of spec.components) {
    lines.push(`### ${component.name} (${KIND_LABEL[component.type] ?? component.type})`, "");
    lines.push(component.responsibility ?? "_No responsibility written down._", "");
    if (component.notes) lines.push(`Notes: ${component.notes}`, "");
    if (component.owner) lines.push(`Owner: ${component.owner}`, "");
    if (component.links.length) lines.push(`Links: ${component.links.join(", ")}`, "");
    if (component.connectionsIn.length) {
      lines.push(`Inbound: ${component.connectionsIn.join(", ")}`, "");
    }
    if (component.connectionsOut.length) {
      lines.push(`Outbound: ${component.connectionsOut.join(", ")}`, "");
    }
  }

  lines.push("## Connections", "");
  if (spec.connections.length === 0) {
    lines.push("_No committed connections._", "");
  } else {
    lines.push("| From | Relationship | To |", "| --- | --- | --- |");
    for (const connection of spec.connections) {
      lines.push(`| ${cell(connection.fromName)} | ${connection.rel} | ${cell(connection.toName)} |`);
    }
    lines.push("");
  }

  lines.push("## Screens", "");
  if (spec.screens.length === 0) {
    lines.push("_No committed screens._", "");
  } else {
    for (const screen of spec.screens) {
      lines.push(`- **${screen.name}**${screen.responsibility ? `: ${screen.responsibility}` : ""}`);
    }
    lines.push("");
  }

  lines.push("## Requirements", "");
  if (spec.requirements.length === 0) {
    lines.push("_No requirement notes._", "");
  } else {
    for (const requirement of spec.requirements) {
      lines.push(`- ${requirement.text}`);
    }
    lines.push("");
  }

  lines.push("## Tasks", "");
  if (spec.tasks.length === 0) {
    lines.push("_No tasks: the plan has no committed items._", "");
  } else {
    lines.push("Build in this order. Data first, then the things that read it.", "");
    for (const task of spec.tasks) {
      const detail = task.detail ? ` — ${task.detail}` : "";
      lines.push(`- [ ] ${task.id} ${task.title}${detail}`);
    }
    lines.push("");
  }

  lines.push("## Proposed, not committed", "");
  if (spec.proposed.length === 0) {
    lines.push("_Nothing waiting for a decision._", "");
  } else {
    lines.push("These are dashed on the canvas. Do not build them.", "");
    for (const item of spec.proposed) {
      const label =
        item.kind === "block"
          ? `${item.name} (${KIND_LABEL[item.type ?? ""] ?? "block"})`
          : item.kind === "note"
            ? item.name
            : `${item.name} (connector)`;
      lines.push(`- ${label}`);
    }
    lines.push("");
  }

  if (spec.warnings.length > 0) {
    lines.push("## Open questions", "");
    for (const warning of spec.warnings) {
      lines.push(`- ${warning.message}`);
    }
    lines.push("");
  }

  return `${lines.join("\n").trimEnd()}\n`;
}
