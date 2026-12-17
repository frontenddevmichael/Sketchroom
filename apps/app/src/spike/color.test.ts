import { describe, expect, it } from "vitest";
import { buildSystemMap, resolveColor, retintPlan, type PaintedElement } from "./color";

describe("resolveColor", () => {
  const read = (name: string) =>
    ({ "--ink": "#0B0B0C", "--tile": "#EAEAEA" })[name] ?? "";

  it("reads a token through the resolver", () => {
    expect(resolveColor("--ink", read)).toBe("#0B0B0C");
  });

  it("passes a literal hex through untouched", () => {
    expect(resolveColor("#ff0000", read)).toBe("#ff0000");
  });

  it("maps the transparent sentinel to the engine value", () => {
    expect(resolveColor("--transparent", read)).toBe("transparent");
  });
});

describe("buildSystemMap", () => {
  const light = { "--ink": "#0B0B0C", "--tile": "#EAEAEA", "--sticky-1": "#F1E4B5" };
  const dark = { "--ink": "#F4F4F1", "--tile": "#222226", "--sticky-1": "#F1E4B5" };

  it("maps every system value that differs between themes", () => {
    const map = buildSystemMap(light, dark);
    expect(map["#0B0B0C"]).toBe("#F4F4F1");
    expect(map["#EAEAEA"]).toBe("#222226");
  });

  it("leaves theme-independent values out of the map", () => {
    const map = buildSystemMap(light, dark);
    expect(map["#F1E4B5"]).toBeUndefined();
  });

  it("is empty when nothing differs", () => {
    expect(buildSystemMap(light, light)).toEqual({});
  });

  it("drops unresolved (empty) values instead of mapping them", () => {
    const map = buildSystemMap({ "--ink": "" }, { "--ink": "#F4F4F1" });
    expect(map).toEqual({});
  });
});

describe("retintPlan", () => {
  const map = { "#0B0B0C": "#F4F4F1", "#EAEAEA": "#222226" };

  const rect = (id: string, strokeColor: string, backgroundColor?: string): PaintedElement => ({
    id,
    strokeColor,
    backgroundColor,
  });

  it("rewrites system stroke and background", () => {
    const plan = retintPlan([rect("a", "#0B0B0C", "#EAEAEA")], map);
    expect(plan.get("a")).toEqual({ strokeColor: "#F4F4F1", backgroundColor: "#222226" });
  });

  it("never touches a person's custom colour", () => {
    const plan = retintPlan([rect("a", "#ff0000", "#00ff00")], map);
    expect(plan.size).toBe(0);
  });

  it("rewrites system paint stored on a card", () => {
    const block: PaintedElement = {
      id: "b",
      customData: { sr: { v: 1, kind: "block", paint: { stroke: "#0B0B0C", fill: "#EAEAEA" } } },
    };
    const plan = retintPlan([block], map);
    expect(plan.get("b")?.customData).toEqual({
      sr: { v: 1, kind: "block", paint: { stroke: "#F4F4F1", fill: "#222226" } },
    });
  });

  it("keeps custom paint on a card when only the other half is system", () => {
    const note: PaintedElement = {
      id: "n",
      customData: { sr: { paint: { fill: "#F1E4B5", stroke: "#0B0B0C" } } },
    };
    const plan = retintPlan([note], map);
    expect(plan.get("n")?.customData).toEqual({
      sr: { paint: { fill: "#F1E4B5", stroke: "#F4F4F1" } },
    });
  });

  it("returns an empty plan for an empty map", () => {
    expect(retintPlan([rect("a", "#0B0B0C")], {}).size).toBe(0);
  });

  it("is idempotent: the rewritten values no longer match", () => {
    const plan = retintPlan([rect("a", "#0B0B0C")], map);
    const rewritten = [{ id: "a", strokeColor: plan.get("a")?.strokeColor }];
    expect(retintPlan(rewritten, map).size).toBe(0);
  });
});
