import { describe, expect, it } from "vitest";
import { beats, compareVersion, mergeVersions, type Versioned } from "../merge";

const record = (id: string, version: number, versionNonce: number): Versioned => ({
  id,
  version,
  versionNonce,
});

describe("compareVersion", () => {
  it("prefers the higher version", () => {
    expect(compareVersion(record("a", 3, 9), record("a", 2, 1))).toBeGreaterThan(0);
  });

  it("prefers the lower nonce on an equal version", () => {
    expect(compareVersion(record("a", 3, 5), record("a", 3, 9))).toBeGreaterThan(0);
    expect(compareVersion(record("a", 3, 9), record("a", 3, 5))).toBeLessThan(0);
  });

  it("treats an equal version and nonce as the same element", () => {
    expect(compareVersion(record("a", 3, 5), record("a", 3, 5))).toBe(0);
    expect(beats(record("a", 3, 5), record("a", 3, 5))).toBe(false);
  });
});

describe("mergeVersions", () => {
  it("applies unknown elements and records their version", () => {
    const versions = new Map<string, Versioned>();
    const { apply, skipped } = mergeVersions(versions, [record("a", 1, 2)]);
    expect(apply.map((element) => element.id)).toEqual(["a"]);
    expect(skipped).toBe(0);
    expect(versions.get("a")).toEqual(record("a", 1, 2));
  });

  it("skips an echo of what we already hold", () => {
    const versions = new Map([["a", record("a", 2, 5)]]);
    const { apply } = mergeVersions(versions, [record("a", 2, 5)]);
    expect(apply).toEqual([]);
  });

  it("applies an out-of-order newer record and ignores a stale one", () => {
    const versions = new Map([["a", record("a", 4, 5)]]);
    const stale = mergeVersions(versions, [record("a", 3, 1)]);
    expect(stale.apply).toEqual([]);
    const newer = mergeVersions(versions, [record("a", 5, 9)]);
    expect(newer.apply).toEqual([record("a", 5, 9)]);
    expect(versions.get("a")).toEqual(record("a", 5, 9));
  });

  it("resolves equal versions by nonce, identically in either arrival order", () => {
    const versions = new Map([["a", record("a", 2, 7)]]);
    const winner = mergeVersions(versions, [record("a", 2, 3)]);
    expect(winner.apply).toEqual([record("a", 2, 3)]);

    const other = new Map([["a", record("a", 2, 3)]]);
    const loser = mergeVersions(other, [record("a", 2, 7)]);
    expect(loser.apply).toEqual([]);
    expect(other.get("a")).toEqual(record("a", 2, 3));
  });
});
