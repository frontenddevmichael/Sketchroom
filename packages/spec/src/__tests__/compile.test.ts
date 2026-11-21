import { describe, expect, it } from "vitest";
import { compile, toMarkdown } from "../index";
import { messyRoom, saasRoom, tinyRoom } from "../fixtures";

describe("compile", () => {
  it("counts only committed items as structure", () => {
    const spec = compile(saasRoom);
    expect(spec.components.map((component) => component.name)).toEqual([
      "App shell",
      "Auth",
      "Billing",
      "Jobs",
      "Paystack",
      "Postgres",
      "Public API",
    ]);
    expect(spec.proposed.map((item) => item.name)).toEqual([
      "Public API calls Reporting",
      "Reporting",
    ]);
    expect(spec.components.some((component) => component.name === "Reporting")).toBe(false);
  });

  it("is deterministic for the same input", () => {
    const first = JSON.stringify(compile(saasRoom));
    const second = JSON.stringify(compile([...saasRoom].reverse()));
    expect(second).toBe(first);
  });

  it("orders tasks data first, screens last", () => {
    const spec = compile(saasRoom);
    expect(spec.tasks[0]?.title).toBe("Implement Postgres");
    const lastComponentTask = spec.tasks.find((task) => task.title === "Implement Billing");
    expect(lastComponentTask).toBeDefined();
    const screenTasks = spec.tasks.filter((task) => task.title === "Implement App shell");
    expect(screenTasks).toHaveLength(1);
    expect(spec.tasks.at(-1)?.title.startsWith("Satisfy:")).toBe(true);
  });

  it("builds connections with resolved names and both directions", () => {
    const spec = compile(tinyRoom);
    expect(spec.connections).toEqual([
      { id: "c-1", from: "b-web", to: "b-api", fromName: "Dashboard", toName: "API", rel: "calls" },
    ]);
    const api = spec.components.find((component) => component.name === "API");
    expect(api?.connectionsIn).toEqual(["Dashboard"]);
    expect(api?.connectionsOut).toEqual([]);
  });

  it("ignores tombstones and reports invalid metadata", () => {
    const spec = compile(messyRoom);
    expect(spec.components.some((component) => component.name === "Gone")).toBe(false);
    expect(spec.warnings.map((warning) => warning.code)).toContain("INVALID_METADATA");
  });

  it("warns on duplicate names, unnamed blocks and empty notes", () => {
    const codes = compile(messyRoom).warnings.map((warning) => warning.code);
    expect(codes).toContain("DUPLICATE_NAME");
    expect(codes).toContain("UNNAMED_BLOCK");
    expect(codes).toContain("EMPTY_NOTE");
  });

  it("warns when a connector end is not a committed block", () => {
    const spec = compile(messyRoom);
    expect(spec.warnings.map((warning) => warning.code)).toContain("UNKNOWN_CONNECTOR_END");
    expect(spec.connections.every((connection) => connection.to !== "m-404")).toBe(true);
  });

  it("warns on orphan blocks only when there is structure to connect to", () => {
    expect(compile(saasRoom).warnings.some((warning) => warning.code === "ORPHAN_BLOCK")).toBe(
      false,
    );
    const withOrphan = compile([
      ...tinyRoom,
      {
        id: "lonely",
        customData: { sr: { v: 1, kind: "block", type: "service", name: "Lonely", status: "committed" } },
      },
    ]);
    expect(withOrphan.warnings.map((warning) => warning.message)).toContain(
      '"Lonely" is not connected to anything.',
    );
  });

  it("produces no warnings for a clean room", () => {
    expect(compile(tinyRoom).warnings).toEqual([]);
  });

  it("writes markdown that never presents proposed items as buildable", () => {
    const markdown = toMarkdown(compile(saasRoom), { roomName: "Payments plan" });
    expect(markdown).toContain("# Payments plan");
    expect(markdown).toContain("## Proposed, not committed");
    expect(markdown).toContain("- Reporting (Service)");
    expect(markdown).toContain("Do not build them.");
    expect(markdown).toContain("- [ ] T-001 Implement Postgres");
    expect(markdown.indexOf("Implement Postgres")).toBeLessThan(
      markdown.indexOf("Implement App shell"),
    );
  });

  it("matches the golden markdown for all three rooms", () => {
    for (const [name, room] of [
      ["tiny", tinyRoom],
      ["saas", saasRoom],
      ["messy", messyRoom],
    ] as const) {
      expect(toMarkdown(compile(room), { roomName: name })).toMatchSnapshot(name);
    }
  });
});
