import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRoomSync, type RoomTransport, type SyncStatus } from "../sync-core";
import type { Versioned } from "../merge";

type Element = Versioned & { updated: number; isDeleted?: boolean };

const element = (id: string, version: number, versionNonce: number, updated = version * 100): Element => ({
  id,
  version,
  versionNonce,
  updated,
});

function fakeTransport(pages: { records: Element[]; next: string | null }[] = []) {
  const pushes: Element[][] = [];
  const sinceCalls: number[] = [];
  const loadCursors: (string | null)[] = [];
  const errors: Error[] = [];
  const transport: RoomTransport<Element> = {
    async load(_roomId, cursor) {
      loadCursors.push(cursor);
      return pages.shift() ?? { records: [], next: null };
    },
    async push(batch) {
      const failure = errors.shift();
      if (failure) throw failure;
      pushes.push(batch.elements);
    },
    async since(_roomId, since) {
      sinceCalls.push(since);
      return [];
    },
  };
  return { transport, pushes, sinceCalls, loadCursors, errors };
}

function setup(transport: RoomTransport<Element>) {
  const applied: Element[][] = [];
  const statuses: SyncStatus[] = [];
  const sync = createRoomSync({
    roomId: "room-1",
    transport,
    applyRemote: (elements) => applied.push(elements),
    onStatus: (status) => statuses.push(status),
  });
  return { sync, applied, statuses };
}

describe("createRoomSync", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("loads every page and applies the merged records once per page", async () => {
    const fake = fakeTransport([
      { records: [element("a", 1, 1)], next: "cursor-2" },
      { records: [element("b", 1, 1)], next: null },
    ]);
    const { sync, applied, statuses } = setup(fake.transport);

    await sync.load();

    expect(fake.loadCursors).toEqual([null, "cursor-2"]);
    expect(applied.flat().map((item) => item.id)).toEqual(["a", "b"]);
    expect(statuses).toEqual([]);
    expect(sync.status()).toBe("saved");
  });

  it("debounces local changes into one push", async () => {
    const fake = fakeTransport();
    const { sync } = setup(fake.transport);

    sync.receiveLocal([element("a", 1, 1)]);
    sync.receiveLocal([element("a", 2, 2), element("b", 1, 1)]);

    await vi.advanceTimersByTimeAsync(149);
    expect(fake.pushes).toEqual([]);

    await vi.advanceTimersByTimeAsync(1);
    expect(fake.pushes).toHaveLength(1);
    expect(fake.pushes[0]?.map((item) => `${item.id}@${item.version}`)).toEqual(["a@2", "b@1"]);
  });

  it("ignores snapshots whose versions did not change", async () => {
    const fake = fakeTransport();
    const { sync } = setup(fake.transport);

    sync.receiveLocal([element("a", 1, 1)]);
    sync.receiveLocal([element("a", 1, 1)]);
    await vi.advanceTimersByTimeAsync(200);

    expect(fake.pushes).toHaveLength(1);
    expect(fake.pushes[0]).toHaveLength(1);
  });

  it("caps a push at 200 elements and sends the rest separately", async () => {
    const fake = fakeTransport();
    const { sync } = setup(fake.transport);
    const many = Array.from({ length: 201 }, (_, index) => element(`e-${index}`, 1, index));

    sync.receiveLocal(many);
    await vi.advanceTimersByTimeAsync(200);

    expect(fake.pushes.map((batch) => batch.length)).toEqual([200, 1]);
  });

  it("does not reapply an echo of our own write", async () => {
    const fake = fakeTransport();
    const { sync, applied } = setup(fake.transport);
    const local = element("a", 3, 4);

    sync.receiveLocal([local]);
    await vi.advanceTimersByTimeAsync(200);
    sync.receiveRemote([local]);

    expect(applied).toEqual([]);
  });

  it("applies a newer remote record once and remembers the newest timestamp", () => {
    const fake = fakeTransport();
    const { sync, applied } = setup(fake.transport);
    const remote = element("a", 2, 9, 5_000);

    sync.receiveRemote([remote]);
    sync.receiveRemote([remote]);

    expect(applied).toEqual([[remote]]);
    expect(sync.lastSeen()).toBe(5_000);
  });

  it("ignores a stale remote record", () => {
    const fake = fakeTransport();
    const { sync, applied } = setup(fake.transport);

    sync.receiveRemote([element("a", 5, 1)]);
    sync.receiveRemote([element("a", 4, 1)]);
    sync.receiveRemote([element("a", 5, 2)]);

    expect(applied).toEqual([[element("a", 5, 1)]]);
    expect(sync.lastSeen()).toBe(500);
  });

  it("buffers while offline and flushes on resume", async () => {
    const fake = fakeTransport();
    const { sync, statuses } = setup(fake.transport);
    fake.errors.push(new Error("offline"));

    sync.receiveLocal([element("a", 1, 1)]);
    await vi.advanceTimersByTimeAsync(200);
    expect(statuses.at(-1)).toBe("offline");

    await sync.resume();
    expect(statuses.at(-1)).toBe("saved");
    expect(fake.pushes.map((batch) => batch.map((item) => item.id))).toEqual([["a"]]);
  });

  it("resumes the live stream from the last seen timestamp minus the overlap window", async () => {
    const fake = fakeTransport();
    const { sync } = setup(fake.transport);

    sync.receiveRemote([element("a", 1, 1, 10_000)]);
    await sync.resume();

    expect(fake.sinceCalls).toEqual([8_000]);
  });

  it("does not push elements the canvas was seeded with", async () => {
    const fake = fakeTransport();
    const applied: Element[][] = [];
    const sync = createRoomSync({
      roomId: "room-1",
      transport: fake.transport,
      seed: [element("a", 4, 4)],
      applyRemote: (elements) => applied.push(elements),
    });

    sync.receiveLocal([element("a", 4, 4)]);
    await vi.advanceTimersByTimeAsync(200);

    expect(fake.pushes).toEqual([]);
    expect(applied).toEqual([]);
  });

  it("still pushes a seeded element once its version moves on", async () => {
    const fake = fakeTransport();
    const sync = createRoomSync({
      roomId: "room-1",
      transport: fake.transport,
      seed: [element("a", 4, 4)],
      applyRemote: () => undefined,
    });

    sync.receiveLocal([element("a", 5, 5)]);
    await vi.advanceTimersByTimeAsync(200);

    expect(fake.pushes.map((batch) => batch.map((item) => `${item.id}@${item.version}`))).toEqual([
      ["a@5"],
    ]);
  });

  it("cancels the pending debounce on dispose", async () => {
    const fake = fakeTransport();
    const { sync } = setup(fake.transport);

    sync.receiveLocal([element("a", 1, 1)]);
    sync.dispose();
    await vi.advanceTimersByTimeAsync(500);

    expect(fake.pushes).toEqual([]);
  });
});
