import { describe, expect, it } from "vitest";
import { srSchema } from "../index";

describe("srSchema", () => {
  it("requires a type on blocks and a relationship on connectors", () => {
    expect(srSchema.safeParse({ v: 1, kind: "block", status: "committed" }).success).toBe(false);
    expect(srSchema.safeParse({ v: 1, kind: "connector", status: "committed" }).success).toBe(
      false,
    );
  });

  it("requires proposed items to name their proposal", () => {
    expect(
      srSchema.safeParse({ v: 1, kind: "block", type: "service", status: "proposed" }).success,
    ).toBe(false);
    expect(
      srSchema.safeParse({
        v: 1,
        kind: "block",
        type: "service",
        status: "proposed",
        proposalId: "p1",
      }).success,
    ).toBe(true);
  });

  it("rejects unknown block types and oversized names", () => {
    expect(
      srSchema.safeParse({ v: 1, kind: "block", type: "microservice", status: "committed" }).success,
    ).toBe(false);
    expect(
      srSchema.safeParse({
        v: 1,
        kind: "block",
        type: "service",
        name: "x".repeat(121),
        status: "committed",
      }).success,
    ).toBe(false);
  });
});
