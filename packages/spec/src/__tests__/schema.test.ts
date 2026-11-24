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

  it("accepts a person-chosen paint and rejects anything that is not a colour", () => {
    const base = { v: 1, kind: "block", type: "service", status: "committed" } as const;
    expect(srSchema.safeParse({ ...base, paint: { fill: "#e8e8e4" } }).success).toBe(true);
    expect(
      srSchema.safeParse({ ...base, paint: { stroke: "#0b0b0c", fill: "transparent" } }).success,
    ).toBe(true);
    expect(srSchema.safeParse({ ...base, paint: { fill: "var(--tile)" } }).success).toBe(false);
    expect(srSchema.safeParse({ ...base, paint: { fill: "red" } }).success).toBe(false);
    expect(srSchema.safeParse({ ...base, paint: { glow: "#fff" } }).success).toBe(false);
  });

  it("accepts fluid element style numbers and rejects out-of-range values", () => {
    const base = { v: 1, kind: "block", type: "service", status: "committed" } as const;
    expect(
      srSchema.safeParse({
        ...base,
        style: {
          radius: 18,
          border: 0,
          textSize: 22,
          textWeight: 600,
          align: "center",
          opacity: 0.9,
          shadow: true,
        },
      }).success,
    ).toBe(true);
    expect(srSchema.safeParse({ ...base, style: { radius: -2 } }).success).toBe(false);
    expect(srSchema.safeParse({ ...base, style: { radius: 200 } }).success).toBe(false);
    expect(srSchema.safeParse({ ...base, style: { textSize: "22px" } }).success).toBe(false);
    expect(srSchema.safeParse({ ...base, style: { glow: "high" } }).success).toBe(false);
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
