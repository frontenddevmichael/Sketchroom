import { srSchema, type BlockType, type Relation, type SrData, type SrElement } from "./schema";
import type {
  Spec,
  SpecComponent,
  SpecConnection,
  SpecProposalItem,
  SpecRequirement,
  SpecScreen,
  SpecTask,
  SpecWarning,
} from "./types";

const TASK_RANK: Record<BlockType, number> = {
  database: 0,
  api: 1,
  service: 2,
  queue: 3,
  external: 4,
  screen: 5,
};

function byName<T extends { name: string; id: string }>(a: T, b: T) {
  return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}

function connectorEnds(element: SrElement): { start: string | null; end: string | null } {
  return {
    start: element.start ?? element.startBinding?.elementId ?? null,
    end: element.end ?? element.endBinding?.elementId ?? null,
  };
}

function slug(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function taskId(index: number) {
  return `T-${String(index + 1).padStart(3, "0")}`;
}

/** Deterministic: no AI, no network, no Date, no locale-dependent output beyond ordering. */
export function compile(elements: SrElement[]): Spec {
  const warnings: SpecWarning[] = [];
  const live = elements.filter((element) => !element.isDeleted);

  const parsed: { element: SrElement; sr: SrData }[] = [];
  for (const element of live) {
    const raw = element.customData?.sr;
    if (raw === undefined || raw === null) continue;
    const result = srSchema.safeParse(raw);
    if (!result.success) {
      warnings.push({
        code: "INVALID_METADATA",
        message: `Element ${element.id} has structure data that does not match the schema.`,
        elementId: element.id,
      });
      continue;
    }
    parsed.push({ element, sr: result.data });
  }

  const blocks = parsed.filter((entry) => entry.sr.kind === "block");
  const connectors = parsed.filter((entry) => entry.sr.kind === "connector");
  const notes = parsed.filter((entry) => entry.sr.kind === "note");

  const committedBlocks = blocks.filter((entry) => entry.sr.status === "committed");

  // Names must be usable in a spec: default to the type, warn when missing.
  const nameCounts = new Map<string, number>();
  for (const entry of committedBlocks) {
    const name = entry.sr.name?.trim();
    if (!name) {
      warnings.push({
        code: "UNNAMED_BLOCK",
        message: `${entry.sr.type ?? "block"} ${entry.element.id} has no name.`,
        elementId: entry.element.id,
      });
      entry.sr.name = entry.sr.type ?? "Unnamed block";
    }
    const key = (entry.sr.name ?? "").toLowerCase();
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  for (const [key, count] of nameCounts) {
    if (count > 1) {
      warnings.push({
        code: "DUPLICATE_NAME",
        message: `${count} committed blocks are named "${key}". A spec needs unique names.`,
      });
    }
  }

  const committedConnectors = connectors.filter((entry) => entry.sr.status === "committed");
  const committedBlockIds = new Set(committedBlocks.map((entry) => entry.element.id));

  const namesById = new Map<string, string>();
  for (const entry of committedBlocks) namesById.set(entry.element.id, entry.sr.name ?? "");

  const connections: SpecConnection[] = [];
  for (const entry of committedConnectors) {
    const { start, end } = connectorEnds(entry.element);
    const missing: string[] = [];
    if (!start || !committedBlockIds.has(start)) missing.push(start ?? "start");
    if (!end || !committedBlockIds.has(end)) missing.push(end ?? "end");
    if (missing.length > 0 || !start || !end) {
      warnings.push({
        code: "UNKNOWN_CONNECTOR_END",
        message: `Connector ${entry.element.id} is not attached to two committed blocks.`,
        elementId: entry.element.id,
      });
      continue;
    }
    connections.push({
      id: entry.element.id,
      from: start,
      to: end,
      fromName: namesById.get(start) ?? start,
      toName: namesById.get(end) ?? end,
      rel: entry.sr.rel ?? "depends",
    });
  }
  connections.sort(
    (a, b) =>
      a.fromName.localeCompare(b.fromName) ||
      a.toName.localeCompare(b.toName) ||
      a.rel.localeCompare(b.rel) ||
      a.id.localeCompare(b.id),
  );

  const inCount = new Map<string, number>();
  const outCount = new Map<string, number>();
  for (const connection of connections) {
    outCount.set(connection.from, (outCount.get(connection.from) ?? 0) + 1);
    inCount.set(connection.to, (inCount.get(connection.to) ?? 0) + 1);
  }

  if (committedBlocks.length > 1) {
    for (const entry of committedBlocks) {
      const id = entry.element.id;
      if ((inCount.get(id) ?? 0) + (outCount.get(id) ?? 0) === 0) {
        warnings.push({
          code: "ORPHAN_BLOCK",
          message: `"${entry.sr.name}" is not connected to anything.`,
          elementId: id,
        });
      }
    }
  }

  const components: SpecComponent[] = committedBlocks
    .map((entry) => ({
      id: entry.element.id,
      name: entry.sr.name ?? "",
      type: entry.sr.type ?? "service",
      responsibility: entry.sr.responsibility?.trim() || null,
      notes: entry.sr.notes?.trim() || null,
      owner: entry.sr.owner?.trim() || null,
      links: entry.sr.links ?? [],
      connectionsIn: [
        ...new Set(
          connections
            .filter((connection) => connection.to === entry.element.id)
            .map((connection) => connection.fromName),
        ),
      ],
      connectionsOut: [
        ...new Set(
          connections
            .filter((connection) => connection.from === entry.element.id)
            .map((connection) => connection.toName),
        ),
      ],
    }))
    .sort(byName);

  const screens: SpecScreen[] = components
    .filter((component) => component.type === "screen")
    .map((component) => ({
      id: component.id,
      name: component.name,
      responsibility: component.responsibility,
    }));

  const requirements: SpecRequirement[] = [];
  for (const entry of notes) {
    if (entry.sr.status !== "committed") continue;
    const text = (entry.sr.name?.trim() || entry.sr.notes?.trim() || "").trim();
    if (!text) {
      warnings.push({
        code: "EMPTY_NOTE",
        message: `Note ${entry.element.id} is empty and was skipped.`,
        elementId: entry.element.id,
      });
      continue;
    }
    requirements.push({ id: entry.element.id, text });
  }
  requirements.sort((a, b) => a.text.localeCompare(b.text) || a.id.localeCompare(b.id));

  const tasks: SpecTask[] = [];
  const ordered = [...components].sort(
    (a, b) => TASK_RANK[a.type] - TASK_RANK[b.type] || byName(a, b),
  );
  for (const component of ordered) {
    const responsibility = component.responsibility
      ? `${component.responsibility.replace(/\.+$/, "")}.`
      : "No responsibility written down on the canvas.";
    const connectionsOut = component.connectionsOut.length
      ? ` Uses: ${component.connectionsOut.join(", ")}.`
      : "";
    tasks.push({
      id: taskId(tasks.length),
      title: `Implement ${component.name}`,
      detail: `${responsibility}${connectionsOut}`,
      derivedFrom: `block:${component.id}`,
    });
  }
  for (const requirement of requirements) {
    tasks.push({
      id: taskId(tasks.length),
      title: `Satisfy: ${requirement.text}`,
      detail: null,
      derivedFrom: `note:${requirement.id}`,
    });
  }

  const allBlockNames = new Map<string, string>();
  for (const entry of blocks) allBlockNames.set(entry.element.id, entry.sr.name ?? "");

  const proposed: SpecProposalItem[] = parsed
    .filter((entry) => entry.sr.status === "proposed")
    .map((entry) => {
      if (entry.sr.kind === "note" && !entry.sr.name && !entry.sr.notes) {
        warnings.push({
          code: "EMPTY_NOTE",
          message: `Proposed note ${entry.element.id} is empty.`,
          elementId: entry.element.id,
        });
      }
      let ordinal = entry.sr.name?.trim() || entry.sr.notes?.trim() || "Untitled";
      if (entry.sr.kind === "connector") {
        const { start, end } = connectorEnds(entry.element);
        const from = start ? allBlockNames.get(start) ?? "?" : "?";
        const to = end ? allBlockNames.get(end) ?? "?" : "?";
        ordinal = `${from} ${entry.sr.rel ?? "depends"} ${to}`;
      }
      return {
        id: entry.element.id,
        kind: entry.sr.kind === "frame" ? "block" : entry.sr.kind,
        name: ordinal,
        type: entry.sr.type ?? null,
        rel: entry.sr.rel ?? null,
        proposalId: entry.sr.proposalId ?? "",
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

  const uniqueWarnings = warnings.filter(
    (warning, index) =>
      warnings.findIndex(
        (other) => other.code === warning.code && other.message === warning.message,
      ) === index,
  );

  return {
    components,
    connections,
    screens,
    requirements,
    tasks,
    proposed,
    warnings: uniqueWarnings,
  };
}

export { slug };
export type { Relation };
