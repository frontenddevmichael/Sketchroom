import { describe, expect, it } from "vitest";
import { resolveMotion, resolveTheme } from "./theme";

describe("resolveTheme", () => {
  it("takes the URL override first so evidence runs are deterministic", () => {
    expect(resolveTheme("dark", null)).toBe("dark");
    expect(resolveTheme("light", "dark")).toBe("light");
  });

  it("falls back to the stored choice", () => {
    expect(resolveTheme(null, "dark")).toBe("dark");
    expect(resolveTheme("sepia", "light")).toBe("light");
  });

  it("defaults to light for a first visit, ignoring the OS preference", () => {
    expect(resolveTheme(null, null)).toBe("light");
    expect(resolveTheme("", "nonsense")).toBe("light");
  });
});

describe("resolveMotion", () => {
  it("lets stored reduced/full override the OS", () => {
    expect(resolveMotion("reduced", false)).toBe("reduced");
    expect(resolveMotion("full", true)).toBe("full");
  });

  it("follows the OS when nothing valid is stored", () => {
    expect(resolveMotion(null, true)).toBe("reduced");
    expect(resolveMotion(null, false)).toBe("full");
    expect(resolveMotion("system", true)).toBe("reduced");
    expect(resolveMotion("nonsense", false)).toBe("full");
  });
});
