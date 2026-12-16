import { convexTest } from "convex-test";
import { describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import rateLimiterTest from "@convex-dev/rate-limiter/test";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

function setup() {
  const t = convexTest(schema, modules);
  rateLimiterTest.register(t);
  return t;
}

const owner = { subject: "user-owner", name: "Ada", email: "ada@example.com" };
const editor = { subject: "user-editor", name: "Bo", email: "bo@example.com" };
const viewer = { subject: "user-viewer", name: "Cy", email: "cy@example.com" };
const stranger = { subject: "user-stranger", name: "Di", email: "di@example.com" };

type TestConvex = ReturnType<typeof setup>;

async function seedRoom(t: TestConvex) {
  const ownerTest = t.withIdentity(owner);
  const roomId = await ownerTest.mutation(api.rooms.create, { name: "Web app" });
  await t.run(async (ctx) => {
    const now = Date.now();
    await ctx.db.insert("roomMembers", {
      roomId,
      userId: editor.subject,
      role: "editor",
      addedAt: now,
    });
    await ctx.db.insert("roomMembers", {
      roomId,
      userId: viewer.subject,
      role: "viewer",
      addedAt: now,
    });
  });
  return roomId;
}

async function expectReject(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toThrow(code);
}

describe("authorization matrix", () => {
  it("rejects signed-out callers", async () => {
    const t = setup();
    await expectReject(t.mutation(api.rooms.create, { name: "Nope" }), "UNAUTHENTICATED");
    await expectReject(t.query(api.rooms.list, {}), "UNAUTHENTICATED");
  });

  it("denies non-members without revealing the room", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const outsider = t.withIdentity(stranger);
    expect(await outsider.query(api.rooms.get, { roomId })).toBeNull();
    expect(await outsider.query(api.members.list, { roomId })).toEqual([]);
    await expectReject(outsider.mutation(api.rooms.rename, { roomId, name: "Mine" }), "NOT_FOUND");
  });

  it("allows viewers to read and not write, editors to read only for room settings", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const viewerTest = t.withIdentity(viewer);
    const editorTest = t.withIdentity(editor);

    expect(await viewerTest.query(api.rooms.get, { roomId })).not.toBeNull();
    expect((await viewerTest.query(api.members.list, { roomId })).length).toBe(3);
    await expectReject(
      viewerTest.mutation(api.rooms.rename, { roomId, name: "Viewer edit" }),
      "FORBIDDEN",
    );
    await expectReject(
      editorTest.mutation(api.rooms.rename, { roomId, name: "Editor edit" }),
      "FORBIDDEN",
    );
    await expectReject(
      editorTest.mutation(api.invites.create, { roomId, role: "viewer" }),
      "FORBIDDEN",
    );
  });

  it("lets only the owner manage members and the room", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const ownerTest = t.withIdentity(owner);
    await ownerTest.mutation(api.rooms.rename, { roomId, name: "Renamed" });
    await ownerTest.mutation(api.members.setRole, {
      roomId,
      userId: viewer.subject,
      role: "editor",
    });
    await ownerTest.mutation(api.members.remove, { roomId, userId: editor.subject });
    await expectReject(
      ownerTest.mutation(api.members.remove, { roomId, userId: owner.subject }),
      "INVALID",
    );
  });

  it("treats the same account as one person across sessions", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    // Convex Auth's subject is `${userId}|${sessionId}`; a new session must
    // still own what the previous one created.
    const firstSession = t.withIdentity({ subject: `${owner.subject}|sess-one` });
    const secondSession = t.withIdentity({ subject: `${owner.subject}|sess-two` });
    const created = await firstSession.mutation(api.rooms.create, { name: "Session room" });

    const rooms = await secondSession.query(api.rooms.list, {});
    expect(rooms.map((room) => room.id)).toContain(created);
    expect(await secondSession.query(api.rooms.get, { roomId })).not.toBeNull();
    expect((await secondSession.query(api.rooms.get, { roomId }))?.role).toBe("owner");
  });

  it("keeps a room visible to every member after a role change", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.withIdentity(owner).mutation(api.members.setRole, {
      roomId,
      userId: viewer.subject,
      role: "editor",
    });
    const rooms = await t.withIdentity(viewer).query(api.rooms.list, {});
    expect(rooms.map((room) => room.id)).toEqual([roomId]);
    expect(rooms[0]?.role).toBe("editor");
  });
});

describe("invites", () => {
  it("accepts a hashed token once and adds the member", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const { token } = await t
      .withIdentity(owner)
      .mutation(api.invites.create, { roomId, role: "viewer", email: "New@Example.com" });

    const acceptTest = t.withIdentity(stranger);
    await acceptTest.mutation(api.invites.accept, { token });
    const rooms = await acceptTest.query(api.rooms.list, {});
    expect(rooms.map((room) => room.id)).toEqual([roomId]);
    await expectReject(acceptTest.mutation(api.invites.accept, { token }), "CONFLICT");
    const invites = await t.withIdentity(owner).query(api.invites.list, { roomId });
    expect(invites[0]?.email).toBe("new@example.com");
    expect(invites[0]?.usedAt).not.toBeNull();
  });

  it("stores no raw token and rejects expired or unknown tokens", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const { token } = await t
      .withIdentity(owner)
      .mutation(api.invites.create, { roomId, role: "viewer" });

    const stored = await t.run(async (ctx) => await ctx.db.query("invites").collect());
    expect(stored[0]?.tokenHash).not.toBe(token);

    await t.run(async (ctx) => {
      const invite = await ctx.db.query("invites").first();
      if (invite) await ctx.db.patch(invite._id, { expiresAt: Date.now() - 1000 });
    });
    await expectReject(
      t.withIdentity(stranger).mutation(api.invites.accept, { token }),
      "CONFLICT",
    );
    await expectReject(
      t.withIdentity(stranger).mutation(api.invites.accept, { token: "a".repeat(64) }),
      "NOT_FOUND",
    );
  });

  it("previews a token without auth and reports its state", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.withIdentity(owner).mutation(api.profiles.ensure, {});
    const { token, expiresAt } = await t
      .withIdentity(owner)
      .mutation(api.invites.create, { roomId, role: "editor" });

    expect(await t.query(api.invites.preview, { token })).toEqual({
      state: "valid",
      roomName: "Web app",
      role: "editor",
      inviterName: "Ada",
      expiresAt,
    });
    expect(await t.query(api.invites.preview, { token: "b".repeat(64) })).toEqual({
      state: "invalid",
    });
    expect(await t.query(api.invites.preview, { token: "short" })).toEqual({ state: "invalid" });

    await t.withIdentity(stranger).mutation(api.invites.accept, { token });
    expect(await t.query(api.invites.preview, { token })).toEqual({
      state: "used",
      roomName: "Web app",
    });
  });

  it("previews an expired token as expired", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const { token } = await t
      .withIdentity(owner)
      .mutation(api.invites.create, { roomId, role: "viewer" });
    await t.run(async (ctx) => {
      const invite = await ctx.db.query("invites").first();
      if (invite) await ctx.db.patch(invite._id, { expiresAt: Date.now() - 1000 });
    });
    expect(await t.query(api.invites.preview, { token })).toEqual({
      state: "expired",
      roomName: "Web app",
    });
  });

  it("rate-limits invite creation per owner", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const ownerTest = t.withIdentity(owner);
    for (let index = 0; index < 20; index += 1) {
      await ownerTest.mutation(api.invites.create, { roomId, role: "viewer" });
    }
    await expect(ownerTest.mutation(api.invites.create, { roomId, role: "viewer" })).rejects.toThrow();
  });
});

describe("credits ledger", () => {
  it("applies a purchase once and replays are no-ops", async () => {
    const t = setup();
    const args = { userId: owner.subject, amount: 100, ref: "pay-1", reason: "Pack" };
    const first = await t.mutation(internal.credits.grantPurchase, args);
    const replay = await t.mutation(internal.credits.grantPurchase, args);
    expect(first).toEqual({ applied: true, balance: 100 });
    expect(replay).toEqual({ applied: false, balance: 100 });
    expect(await t.withIdentity(owner).query(api.credits.balance, {})).toBe(100);
    expect((await t.withIdentity(owner).query(api.credits.ledger, {})).length).toBe(1);
  });

  it("refuses to reserve more than the balance and never goes negative", async () => {
    const t = setup();
    await t.mutation(internal.credits.grantPurchase, {
      userId: owner.subject,
      amount: 10,
      ref: "pay-2",
      reason: "Pack",
    });
    await t.mutation(internal.credits.reserve, {
      userId: owner.subject,
      amount: 8,
      ref: "run-1",
      reason: "Build",
    });
    await expectReject(
      t.mutation(internal.credits.reserve, {
        userId: owner.subject,
        amount: 5,
        ref: "run-2",
        reason: "Build",
      }),
      "INSUFFICIENT_CREDITS",
    );
    expect(await t.withIdentity(owner).query(api.credits.balance, {})).toBe(2);
  });

  it("treats a repeated reserve and a repeated refund as one entry", async () => {
    const t = setup();
    await t.mutation(internal.credits.grantPurchase, {
      userId: owner.subject,
      amount: 10,
      ref: "pay-3",
      reason: "Pack",
    });
    const reserve = await t.mutation(internal.credits.reserve, {
      userId: owner.subject,
      amount: 4,
      ref: "run-3",
      reason: "Build",
    });
    const reserveAgain = await t.mutation(internal.credits.reserve, {
      userId: owner.subject,
      amount: 4,
      ref: "run-3",
      reason: "Build",
    });
    expect(reserve).toEqual({ applied: true, balance: 6 });
    expect(reserveAgain).toEqual({ applied: false, balance: 6 });

    await t.mutation(internal.credits.refund, {
      userId: owner.subject,
      amount: 4,
      ref: "run-3",
      reason: "Provider failed",
    });
    const refundAgain = await t.mutation(internal.credits.refund, {
      userId: owner.subject,
      amount: 4,
      ref: "run-3",
      reason: "Provider failed",
    });
    expect(refundAgain).toEqual({ applied: false, balance: 10 });
    await expectReject(
      t.mutation(internal.credits.refund, {
        userId: owner.subject,
        amount: 4,
        ref: "never-reserved",
        reason: "Refund",
      }),
      "CONFLICT",
    );
  });

  it("tops users up to the monthly floor once per month", async () => {
    vi.stubEnv("MONTHLY_GRANT_CREDITS", "20");
    const t = setup();
    await t.mutation(internal.credits.grantPurchase, {
      userId: owner.subject,
      amount: 5,
      ref: "pay-4",
      reason: "Pack",
    });
    const first = await t.mutation(internal.credits.grantMonthly, {
      userId: owner.subject,
      period: "2026-11",
    });
    const second = await t.mutation(internal.credits.grantMonthly, {
      userId: owner.subject,
      period: "2026-11",
    });
    expect(first).toEqual({ granted: 15, balance: 20 });
    expect(second).toEqual({ granted: 0, balance: 20 });
    vi.unstubAllEnvs();
  });
});

describe("deletion cascades", () => {
  it("deletes the room, its elements, invites, comments and members", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.run(async (ctx) => {
      await ctx.db.insert("elements", {
        roomId,
        elementId: "el-1",
        version: 1,
        versionNonce: 1,
        isDeleted: false,
        data: { type: "rectangle" },
        updatedAt: Date.now(),
      });
      await ctx.db.insert("comments", {
        roomId,
        authorId: owner.subject,
        body: "Looks right",
        createdAt: Date.now(),
      });
    });
    await t.withIdentity(owner).mutation(api.rooms.remove, { roomId });

    const counts = await t.run(async (ctx) => ({
      rooms: (await ctx.db.query("rooms").collect()).length,
      members: (await ctx.db.query("roomMembers").collect()).length,
      elements: (await ctx.db.query("elements").collect()).length,
      comments: (await ctx.db.query("comments").collect()).length,
    }));
    expect(counts).toEqual({ rooms: 0, members: 0, elements: 0, comments: 0 });
    expect(await t.withIdentity(owner).query(api.rooms.list, {})).toEqual([]);
  });

  it("removes owned rooms, memberships, credits and the profile on account deletion", async () => {
    const t = setup();
    const ownRoom = await seedRoom(t);
    const otherRoom = await t.withIdentity(editor).mutation(api.rooms.create, { name: "Other" });
    await t.withIdentity(owner).mutation(api.invites.create, { roomId: ownRoom, role: "viewer" });
    await t.mutation(internal.credits.grantPurchase, {
      userId: owner.subject,
      amount: 30,
      ref: "pay-5",
      reason: "Pack",
    });

    await t.withIdentity(owner).mutation(api.profiles.ensure, {});
    await t.withIdentity(owner).mutation(api.settings.deleteAccount, {
      confirm: "delete my account",
    });

    expect(await t.withIdentity(owner).query(api.rooms.list, {})).toEqual([]);
    expect(await t.withIdentity(owner).query(api.profiles.me, {})).toBeNull();
    expect(await t.withIdentity(editor).query(api.rooms.get, { roomId: ownRoom })).toBeNull();
    expect(await t.withIdentity(editor).query(api.rooms.get, { roomId: otherRoom })).not.toBeNull();
    const leftovers = await t.run(async (ctx) => ({
      invites: (await ctx.db.query("invites").collect()).length,
      profiles: (await ctx.db.query("profiles").collect()).length,
      ledger: (await ctx.db.query("creditLedger").collect()).length,
      balances: (await ctx.db.query("creditBalances").collect()).length,
    }));
    expect(leftovers).toEqual({ invites: 0, profiles: 1, ledger: 0, balances: 0 });
  });
});

describe("settings", () => {
  it("creates a profile on first sign-in and updates it", async () => {
    const t = setup();
    const ownerTest = t.withIdentity(owner);
    await ownerTest.mutation(api.profiles.ensure, {});
    expect((await ownerTest.query(api.profiles.me, {}))?.name).toBe("Ada");
    await ownerTest.mutation(api.settings.setHideAi, { hideAi: true });
    await ownerTest.mutation(api.settings.updateProfile, { name: "Ada L" });
    const profile = await ownerTest.query(api.profiles.me, {});
    expect(profile?.name).toBe("Ada L");
    expect(profile?.hideAi).toBe(true);
  });

  it("sets and removes an avatar through storage", async () => {
    const t = setup();
    const ownerTest = t.withIdentity(owner);
    await ownerTest.mutation(api.profiles.ensure, {});

    const uploadUrl = await ownerTest.mutation(api.settings.avatarUploadUrl, {});
    expect(typeof uploadUrl).toBe("string");

    const storageId = await t.run(async (ctx) =>
      ctx.storage.store(new Blob(["fake-png"], { type: "image/png" })),
    );
    await ownerTest.mutation(api.settings.updateAvatar, { storageId });
    const withAvatar = await ownerTest.query(api.profiles.me, {});
    expect(withAvatar?.avatarUrl).toBeTruthy();

    await ownerTest.mutation(api.settings.removeAvatar, {});
    expect((await ownerTest.query(api.profiles.me, {}))?.avatarUrl).toBeNull();
  });

  it("repairs a placeholder profile from the token claims on sign-in", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.run(async (ctx) => {
      await ctx.db.insert("profiles", {
        userId: editor.subject,
        name: "Member",
        createdAt: Date.now(),
        hideAi: false,
      });
    });

    await t.withIdentity(editor).mutation(api.profiles.ensure, {});
    expect((await t.withIdentity(editor).query(api.profiles.me, {}))?.name).toBe("Bo");
    const rows = await t.withIdentity(owner).query(api.members.list, { roomId });
    expect(rows.find((row) => row.userId === editor.subject)).toMatchObject({
      name: "Bo",
      email: "bo@example.com",
    });
  });

  it("keeps a name the person set and still reports the email", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const editorTest = t.withIdentity(editor);
    await editorTest.mutation(api.profiles.ensure, {});
    await editorTest.mutation(api.settings.updateProfile, { name: "Bo T" });
    await editorTest.mutation(api.profiles.ensure, {});

    expect((await editorTest.query(api.profiles.me, {}))?.name).toBe("Bo T");
    expect((await editorTest.query(api.profiles.me, {}))?.email).toBe("bo@example.com");
    const rows = await t.withIdentity(owner).query(api.members.list, { roomId });
    expect(rows.find((row) => row.userId === editor.subject)).toMatchObject({
      name: "Bo T",
      email: "bo@example.com",
    });
  });

  it("exports only the caller's data", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.mutation(internal.credits.grantPurchase, {
      userId: owner.subject,
      amount: 12,
      ref: "pay-6",
      reason: "Pack",
    });
    const exported = await t.withIdentity(owner).query(api.settings.exportData, {});
    expect(exported.rooms.map((room) => room.id)).toContain(roomId as Id<"rooms">);
    expect(exported.credits.balance).toBe(12);
    expect(exported.credits.ledger.length).toBe(1);

    const editorExport = await t.withIdentity(editor).query(api.settings.exportData, {});
    expect(editorExport.rooms).toEqual([]);
    expect(editorExport.credits.balance).toBe(0);
  });
});

function element(id: string, version: number, versionNonce: number, marker = "one") {
  return {
    id,
    type: "rectangle",
    version,
    versionNonce,
    isDeleted: false,
    data: {
      type: "rectangle",
      id,
      version,
      marker,
      customData: {
        sr: { v: 1, kind: "block", type: "service", name: id, status: "committed" },
      },
    },
  };
}

describe("elements sync", () => {
  it("rejects signed-out and viewer writes, and accepts editor writes", async () => {
    const t = setup();
    const roomId = await seedRoom(t);

    await expectReject(
      t.mutation(api.elements.push, { roomId, elements: [element("el-a", 1, 1)] }),
      "UNAUTHENTICATED",
    );
    await expectReject(
      t
        .withIdentity(viewer)
        .mutation(api.elements.push, { roomId, elements: [element("el-a", 1, 1)] }),
      "FORBIDDEN",
    );
    expect(
      await t.withIdentity(stranger).query(api.elements.load, { roomId }),
    ).toEqual({ elements: [], nextCursor: null });

    const result = await t
      .withIdentity(editor)
      .mutation(api.elements.push, { roomId, elements: [element("el-a", 1, 1)] });
    expect(result.accepted).toBe(1);
    const page = await t.withIdentity(viewer).query(api.elements.load, { roomId });
    expect(page.elements.map((item) => item.id)).toEqual(["el-a"]);
    expect(page.elements[0]?.isDeleted).toBe(false);
  });

  it("applies last-writer-wins by version and then versionNonce", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const editorTest = t.withIdentity(editor);

    await editorTest.mutation(api.elements.push, {
      roomId,
      elements: [element("el-b", 2, 10, "newer")],
    });
    const older = await editorTest.mutation(api.elements.push, {
      roomId,
      elements: [element("el-b", 1, 1, "older")],
    });
    expect(older.skipped).toBe(1);

    const tieWin = await editorTest.mutation(api.elements.push, {
      roomId,
      elements: [element("el-b", 2, 5, "tie")],
    });
    expect(tieWin.accepted).toBe(1);
    const tieLose = await editorTest.mutation(api.elements.push, {
      roomId,
      elements: [element("el-b", 2, 7, "late")],
    });
    expect(tieLose.skipped).toBe(1);
    const same = await editorTest.mutation(api.elements.push, {
      roomId,
      elements: [element("el-b", 2, 5, "again")],
    });
    expect(same.skipped).toBe(1);

    const page = await editorTest.query(api.elements.load, { roomId });
    expect(page.elements[0]?.data).toMatchObject({ marker: "tie", version: 2 });
  });

  it("stores tombstones and returns them to other members", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.withIdentity(editor).mutation(api.elements.push, {
      roomId,
      elements: [
        {
          ...element("el-c", 3, 3),
          isDeleted: true,
        },
      ],
    });
    const page = await t.withIdentity(viewer).query(api.elements.load, { roomId });
    expect(page.elements[0]?.isDeleted).toBe(true);
  });

  it("rejects unknown types, oversized payloads and oversized batches", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const editorTest = t.withIdentity(editor);

    await expectReject(
      editorTest.mutation(api.elements.push, {
        roomId,
        elements: [{ ...element("el-d", 1, 1), type: "image" }],
      }),
      "INVALID",
    );
    const huge = { ...element("el-e", 1, 1), data: { blob: "x".repeat(140 * 1024) } };
    await expectReject(
      editorTest.mutation(api.elements.push, { roomId, elements: [huge] }),
      "INVALID",
    );
    const batch = Array.from({ length: 201 }, (_, index) =>
      element(`el-batch-${index}`, 1, 1),
    );
    await expectReject(
      editorTest.mutation(api.elements.push, { roomId, elements: batch }),
      "INVALID",
    );
  });

  it("pages the initial load and streams with an overlap window", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const editorTest = t.withIdentity(editor);
    const first = await editorTest.mutation(api.elements.push, {
      roomId,
      elements: [element("el-1", 1, 1), element("el-2", 1, 2)],
    });
    await editorTest.mutation(api.elements.push, {
      roomId,
      elements: [element("el-3", 1, 3)],
    });

    const pageOne = await editorTest.query(api.elements.load, { roomId, limit: 2 });
    expect(pageOne.elements.map((item) => item.id)).toEqual(["el-1", "el-2"]);
    expect(pageOne.nextCursor).not.toBeNull();
    const pageTwo = await editorTest.query(api.elements.load, {
      roomId,
      limit: 2,
      cursor: pageOne.nextCursor ?? 0,
    });
    expect(pageTwo.elements.map((item) => item.id)).toEqual(["el-3"]);
    expect(pageTwo.nextCursor).toBeNull();

    const stream = await editorTest.query(api.elements.since, {
      roomId,
      since: first.updatedAt - 10,
    });
    expect(stream.map((item) => item.id)).toEqual(["el-1", "el-2", "el-3"]);
  });

  it("round-trips the element object through data, as the canvas sends it", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const canvasElement = {
      id: "el-canvas",
      type: "rectangle",
      version: 7,
      versionNonce: 9,
      isDeleted: false,
      x: 120.5,
      y: 80,
      width: 200,
      height: 96,
      customData: { sr: { v: 1, kind: "block", type: "api", name: "Room API", status: "committed" } },
    };
    await t.withIdentity(editor).mutation(api.elements.push, {
      roomId,
      elements: [
        {
          id: canvasElement.id,
          type: canvasElement.type,
          version: canvasElement.version,
          versionNonce: canvasElement.versionNonce,
          isDeleted: canvasElement.isDeleted,
          data: canvasElement,
        },
      ],
    });
    const page = await t.withIdentity(editor).query(api.elements.load, { roomId });
    expect(page.elements[0]?.data).toEqual(canvasElement);
  });
});

describe("room previews", () => {
  function block(id: string, x: number, y: number, status = "committed", type = "service") {
    return {
      id,
      type: "rectangle",
      version: 1,
      versionNonce: 1,
      isDeleted: false,
      data: {
        id,
        type: "rectangle",
        x,
        y,
        width: 200,
        height: 96,
        customData: { sr: { v: 1, kind: "block", type, name: id, status } },
      },
    };
  }

  function connector(id: string, x: number, y: number, status = "committed") {
    return {
      id,
      type: "arrow",
      version: 1,
      versionNonce: 1,
      isDeleted: false,
      data: {
        id,
        type: "arrow",
        x,
        y,
        points: [
          [0, 0],
          [120, 0],
        ],
        customData: { sr: { v: 1, kind: "connector", rel: "calls", status } },
      },
    };
  }

  it("returns block and connector geometry to a member", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.withIdentity(editor).mutation(api.elements.push, {
      roomId,
      elements: [block("Web", 100, 80), connector("Web-API", 300, 128)],
    });

    const [scene] = await t.withIdentity(viewer).query(api.elements.previews, {
      roomIds: [roomId],
    });
    expect(scene?.roomId).toBe(roomId);
    expect(scene?.blocks).toEqual([
      { x: 100, y: 80, w: 200, h: 96, type: "service", name: "Web", status: "committed" },
    ]);
    expect(scene?.links).toEqual([
      {
        points: [
          [300, 128],
          [420, 128],
        ],
        status: "committed",
      },
    ]);
  });

  it("keeps the line-weight state and drops tombstones", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const ghost = block("Ghost", 0, 0, "proposed");
    const removed = { ...block("Gone", 400, 0), isDeleted: true };
    await t.withIdentity(editor).mutation(api.elements.push, {
      roomId,
      elements: [ghost, removed, connector("Ghost-link", 200, 48, "proposed")],
    });

    const [scene] = await t.withIdentity(editor).query(api.elements.previews, {
      roomIds: [roomId],
    });
    expect(scene?.blocks.map((item) => [item.name, item.status])).toEqual([["Ghost", "proposed"]]);
    expect(scene?.links.map((item) => item.status)).toEqual(["proposed"]);
  });

  it("returns nothing for rooms the caller cannot see, and never throws on hostile data", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.withIdentity(editor).mutation(api.elements.push, {
      roomId,
      elements: [
        {
          id: "el-bad",
          type: "rectangle",
          version: 1,
          versionNonce: 1,
          isDeleted: false,
          data: {
            id: "el-bad",
            type: "rectangle",
            x: "nope",
            y: 0,
            width: 200,
            height: 96,
            customData: { sr: { v: 1, kind: "block", type: "not-a-type", status: "committed" } },
          },
        },
        {
          id: "el-null",
          type: "rectangle",
          version: 1,
          versionNonce: 1,
          isDeleted: false,
          data: null,
        },
      ],
    });

    const [scene] = await t.withIdentity(editor).query(api.elements.previews, {
      roomIds: [roomId],
    });
    expect(scene?.blocks).toEqual([]);
    expect(scene?.links).toEqual([]);

    const outsider = t.withIdentity(stranger);
    expect(await outsider.query(api.elements.previews, { roomIds: [roomId] })).toEqual([]);
    await expectReject(t.query(api.elements.previews, { roomIds: [roomId] }), "UNAUTHENTICATED");
  });

  it("caps how many rooms one call may preview", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const tooMany = Array.from({ length: 33 }, () => roomId);
    await expectReject(
      t.withIdentity(owner).query(api.elements.previews, { roomIds: tooMany }),
      "INVALID",
    );
  });
});

describe("presence", () => {
  it("shows other members and other tabs of the same member, never the caller's tab", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const ownerTest = t.withIdentity(owner);
    await ownerTest.mutation(api.presence.heartbeat, {
      roomId,
      clientId: "owner-tab-1",
      x: 10,
      y: 20,
      state: "active",
    });
    await ownerTest.mutation(api.presence.heartbeat, {
      roomId,
      clientId: "owner-tab-2",
      x: 11,
      y: 21,
      state: "active",
    });
    await t.withIdentity(editor).mutation(api.presence.heartbeat, {
      roomId,
      clientId: "editor-tab",
      x: 30,
      y: 40,
      state: "idle",
    });

    const seenByOwnerTab1 = await ownerTest.query(api.presence.list, {
      roomId,
      clientId: "owner-tab-1",
    });
    expect(seenByOwnerTab1.map((row) => row.clientId).sort()).toEqual([
      "editor-tab",
      "owner-tab-2",
    ]);
    expect(seenByOwnerTab1.find((row) => row.clientId === "editor-tab")).toMatchObject({
      x: 30,
      y: 40,
      state: "idle",
      name: "Bo",
    });

    const seenByOwnerTab2 = await ownerTest.query(api.presence.list, {
      roomId,
      clientId: "owner-tab-2",
    });
    expect(seenByOwnerTab2.map((row) => row.clientId).sort()).toEqual([
      "editor-tab",
      "owner-tab-1",
    ]);

    const seenByEditor = await t.withIdentity(editor).query(api.presence.list, {
      roomId,
      clientId: "editor-tab",
    });
    expect(seenByEditor.map((row) => row.clientId).sort()).toEqual([
      "owner-tab-1",
      "owner-tab-2",
    ]);
  });

  it("keeps one row per tab and updates it on heartbeat", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const editorTest = t.withIdentity(editor);
    await editorTest.mutation(api.presence.heartbeat, {
      roomId,
      clientId: "tab-a",
      x: 1,
      y: 2,
      state: "active",
    });
    await editorTest.mutation(api.presence.heartbeat, {
      roomId,
      clientId: "tab-a",
      x: 8,
      y: 9,
      state: "active",
    });

    const rows = await t.run(async (ctx) => await ctx.db.query("roomPresence").collect());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ x: 8, y: 9, clientId: "tab-a" });
  });

  it("hides stale rows, removes only the leaving tab and rejects non-members", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const editorTest = t.withIdentity(editor);
    await editorTest.mutation(api.presence.heartbeat, {
      roomId,
      clientId: "tab-a",
      x: 1,
      y: 1,
      state: "active",
    });
    await editorTest.mutation(api.presence.heartbeat, {
      roomId,
      clientId: "tab-b",
      x: 2,
      y: 2,
      state: "active",
    });

    await t.run(async (ctx) => {
      const row = await ctx.db.query("roomPresence").first();
      if (row) await ctx.db.patch(row._id, { seenAt: Date.now() - 60_000 });
    });
    const afterStale = await t.withIdentity(owner).query(api.presence.list, {
      roomId,
      clientId: "owner-tab",
    });
    expect(afterStale.map((row) => row.clientId)).toEqual(["tab-b"]);

    await editorTest.mutation(api.presence.leave, { roomId, clientId: "tab-b" });
    expect(
      await t.withIdentity(owner).query(api.presence.list, { roomId, clientId: "owner-tab" }),
    ).toEqual([]);
    expect(await t.run(async (ctx) => (await ctx.db.query("roomPresence").collect()).length)).toBe(1);

    expect(
      await t.withIdentity(stranger).query(api.presence.list, { roomId, clientId: "tab-a" }),
    ).toEqual([]);
    await expectReject(
      t.withIdentity(stranger).mutation(api.presence.heartbeat, {
        roomId,
        clientId: "tab-x",
        x: 0,
        y: 0,
        state: "active",
      }),
      "NOT_FOUND",
    );
  });

  it("rejects a missing or oversized tab id", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await expectReject(
      t.withIdentity(editor).mutation(api.presence.heartbeat, {
        roomId,
        clientId: "",
        x: 0,
        y: 0,
        state: "active",
      }),
      "INVALID",
    );
    await expectReject(
      t.withIdentity(editor).mutation(api.presence.heartbeat, {
        roomId,
        clientId: "x".repeat(65),
        x: 0,
        y: 0,
        state: "active",
      }),
      "INVALID",
    );
  });

  it("rate-limits heartbeats per tab and room", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    const editorTest = t.withIdentity(editor);
    for (let index = 0; index < 60; index += 1) {
      await editorTest.mutation(api.presence.heartbeat, {
        roomId,
        clientId: "tab-a",
        x: index,
        y: index,
        state: "active",
      });
    }
    await expect(
      editorTest.mutation(api.presence.heartbeat, {
        roomId,
        clientId: "tab-a",
        x: 0,
        y: 0,
        state: "active",
      }),
    ).rejects.toThrow();
  });

  it("drops presence rows when the room is deleted", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.withIdentity(editor).mutation(api.presence.heartbeat, {
      roomId,
      clientId: "tab-a",
      x: 1,
      y: 1,
      state: "active",
    });
    await t.withIdentity(owner).mutation(api.rooms.remove, { roomId });
    expect(await t.run(async (ctx) => (await ctx.db.query("roomPresence").collect()).length)).toBe(0);
  });
});

describe("rooms.stats", () => {
  it("counts live rooms, distinct collaborators and this month's proposals", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.run(async (ctx) => {
      await ctx.db.insert("proposals", {
        roomId,
        createdBy: owner.subject,
        action: "build",
        status: "ready",
        creditsReserved: 0,
        creditsCharged: 60,
        model: "test-model",
        createdAt: Date.now(),
        elementIds: [],
      });
    });
    expect(await t.withIdentity(owner).query(api.rooms.stats, {})).toEqual({
      rooms: 1,
      collaborators: 2,
      proposalsThisMonth: 1,
    });
    expect(await t.withIdentity(stranger).query(api.rooms.stats, {})).toEqual({
      rooms: 0,
      collaborators: 0,
      proposalsThisMonth: 0,
    });
  });

  it("excludes archived rooms from the counts", async () => {
    const t = setup();
    const roomId = await seedRoom(t);
    await t.withIdentity(owner).mutation(api.rooms.archive, { roomId, archived: true });
    expect(await t.withIdentity(owner).query(api.rooms.stats, {})).toEqual({
      rooms: 0,
      collaborators: 0,
      proposalsThisMonth: 0,
    });
  });
});
