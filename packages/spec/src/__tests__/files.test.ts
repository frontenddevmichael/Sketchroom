import { describe, expect, it } from "vitest";
import { compile, toFiles } from "../index";
import { messyRoom, saasRoom, tinyRoom } from "../fixtures";

describe("toFiles", () => {
  it("writes an instruction file, the spec, tasks and one file per component", () => {
    const files = toFiles(compile(saasRoom), { roomName: "SaaS" });
    expect(Object.keys(files)).toEqual(
      expect.arrayContaining([
        "00-AGENT-INSTRUCTIONS.md",
        "SPEC.md",
        "TASKS.md",
        "components/public-api.md",
        "components/postgres.md",
      ]),
    );
    expect(files["components/app-shell.md"]).toContain("App shell");
  });

  it("tells the agent not to invent structure and lists unknowns when there are any", () => {
    const clean = toFiles(compile(saasRoom), { roomName: "SaaS" })["00-AGENT-INSTRUCTIONS.md"] ?? "";
    expect(clean).toContain("Do not invent components");
    expect(clean).not.toContain("## Unknowns to resolve");

    const messy = toFiles(compile(messyRoom), { roomName: "Messy" })["00-AGENT-INSTRUCTIONS.md"] ?? "";
    expect(messy).toContain("## Unknowns to resolve");
    expect(messy).toContain("is not connected to anything");
    expect(Object.keys(toFiles(compile(saasRoom), { roomName: "SaaS" }))).toHaveLength(
      3 + compile(saasRoom).components.length,
    );
  });

  it("is deterministic and handles an empty plan", () => {
    const empty = toFiles(compile([]), { roomName: "Blank" });
    expect(empty["00-AGENT-INSTRUCTIONS.md"]).toContain("nothing to build yet");
    expect(empty["SPEC.md"]).toContain("_No committed components._");
    expect(Object.keys(empty)).toHaveLength(3);
    expect(toFiles(compile(tinyRoom), { roomName: "Tiny" })).toEqual(
      toFiles(compile(tinyRoom), { roomName: "Tiny" }),
    );
  });

  it("keeps component file names unique", () => {
    const room = [
      ...tinyRoom,
      {
        id: "dup-1",
        customData: { sr: { v: 1, kind: "block", type: "api" as const, name: "API", status: "committed" as const } },
      },
    ];
    const files = toFiles(compile(room), { roomName: "Dup" });
    const componentFiles = Object.keys(files).filter((path) => path.startsWith("components/"));
    expect(new Set(componentFiles).size).toBe(componentFiles.length);
    expect(componentFiles).toContain("components/api-dup-1.md");
  });
});
