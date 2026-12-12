import { describe, expect, it } from "vitest";
import { pointerMode } from "../pointer-mode";

const onCanvas = { onCanvas: true, editing: false };

describe("pointerMode", () => {
  it("draws the arrowhead where the canvas has nothing to say", () => {
    expect(pointerMode({ ...onCanvas, cursor: "none" })).toBe("spear");
    expect(pointerMode({ ...onCanvas, cursor: "auto" })).toBe("spear");
    expect(pointerMode({ ...onCanvas, cursor: "default" })).toBe("spear");
    expect(pointerMode({ ...onCanvas, cursor: "" })).toBe("spear");
  });

  it("lets the engine cursor through for handles, pan and shape tools", () => {
    for (const cursor of ["nwse-resize", "nesw-resize", "ns-resize", "ew-resize", "grab", "grabbing", "crosshair", "move", "pointer"]) {
      expect(pointerMode({ ...onCanvas, cursor })).toBe("engine");
    }
  });

  it("hides the pointer when a text field owns the caret", () => {
    expect(pointerMode({ onCanvas: true, editing: true, cursor: "text" })).toBe("hidden");
    expect(pointerMode({ onCanvas: true, editing: true, cursor: "none" })).toBe("hidden");
  });

  it("hides the pointer off the canvas", () => {
    expect(pointerMode({ onCanvas: false, editing: false, cursor: "none" })).toBe("hidden");
    expect(pointerMode({ onCanvas: false, editing: false, cursor: "grab" })).toBe("hidden");
  });
});
