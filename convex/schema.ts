import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

const role = v.union(v.literal("owner"), v.literal("editor"), v.literal("viewer"));

export default defineSchema({
  ...authTables,

  profiles: defineTable({
    userId: v.string(),
    name: v.string(),
    email: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
    createdAt: v.number(),
    hideAi: v.boolean(),
    onboardedAt: v.optional(v.number()),
  }).index("by_user", ["userId"]),

  rooms: defineTable({
    ownerId: v.string(),
    name: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
    archivedAt: v.optional(v.number()),
    thumbnailStorageId: v.optional(v.id("_storage")),
    aiEnabled: v.boolean(),
  }).index("by_owner", ["ownerId"]),

  roomMembers: defineTable({
    roomId: v.id("rooms"),
    userId: v.string(),
    role,
    addedAt: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_user", ["userId"])
    .index("by_room_user", ["roomId", "userId"]),

  roomPresence: defineTable({
    roomId: v.id("rooms"),
    userId: v.string(),
    clientId: v.string(),
    name: v.string(),
    x: v.number(),
    y: v.number(),
    state: v.union(v.literal("active"), v.literal("idle")),
    seenAt: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_room_member_tab", ["roomId", "userId", "clientId"])
    .index("by_seen", ["seenAt"]),

  invites: defineTable({
    roomId: v.id("rooms"),
    email: v.optional(v.string()),
    tokenHash: v.string(),
    role: v.union(v.literal("editor"), v.literal("viewer")),
    expiresAt: v.number(),
    createdBy: v.string(),
    usedAt: v.optional(v.number()),
  })
    .index("by_room", ["roomId"])
    .index("by_token_hash", ["tokenHash"])
    .index("by_creator", ["createdBy"]),

  elements: defineTable({
    roomId: v.id("rooms"),
    elementId: v.string(),
    version: v.number(),
    versionNonce: v.number(),
    isDeleted: v.boolean(),
    data: v.any(),
    updatedAt: v.number(),
    proposalId: v.optional(v.string()),
  })
    .index("by_room_element", ["roomId", "elementId"])
    .index("by_room_updated", ["roomId", "updatedAt"])
    .index("by_updated", ["updatedAt"])
    .index("by_proposal", ["proposalId"]),

  snapshots: defineTable({
    roomId: v.id("rooms"),
    createdBy: v.string(),
    kind: v.union(v.literal("auto"), v.literal("manual"), v.literal("pre-restore")),
    name: v.optional(v.string()),
    storageId: v.id("_storage"),
    elementCount: v.number(),
    createdAt: v.number(),
  }).index("by_room", ["roomId"]),

  proposals: defineTable({
    roomId: v.id("rooms"),
    createdBy: v.string(),
    action: v.union(v.literal("build"), v.literal("review"), v.literal("prompt")),
    prompt: v.optional(v.string()),
    status: v.union(
      v.literal("pending"),
      v.literal("ready"),
      v.literal("failed"),
      v.literal("accepted"),
      v.literal("partial"),
      v.literal("rejected"),
    ),
    creditsReserved: v.number(),
    creditsCharged: v.number(),
    model: v.string(),
    createdAt: v.number(),
    elementIds: v.array(v.string()),
  })
    .index("by_room", ["roomId"])
    .index("by_creator", ["createdBy"]),

  comments: defineTable({
    roomId: v.id("rooms"),
    authorId: v.string(),
    parentId: v.optional(v.id("comments")),
    elementId: v.optional(v.string()),
    x: v.optional(v.number()),
    y: v.optional(v.number()),
    body: v.string(),
    resolvedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_author", ["authorId"]),

  creditBalances: defineTable({
    userId: v.string(),
    balance: v.number(),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  creditLedger: defineTable({
    userId: v.string(),
    delta: v.number(),
    kind: v.union(
      v.literal("grant"),
      v.literal("purchase"),
      v.literal("reserve"),
      v.literal("refund"),
      v.literal("adjust"),
    ),
    ref: v.string(),
    reason: v.string(),
    idempotencyKey: v.string(),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_key", ["idempotencyKey"]),

  payments: defineTable({
    userId: v.string(),
    provider: v.literal("paystack"),
    reference: v.string(),
    packId: v.string(),
    amount: v.number(),
    currency: v.string(),
    status: v.union(v.literal("pending"), v.literal("success"), v.literal("failed")),
    createdAt: v.number(),
    verifiedAt: v.optional(v.number()),
  })
    .index("by_reference", ["reference"])
    .index("by_user", ["userId"]),

  webhookEvents: defineTable({
    provider: v.string(),
    eventKey: v.string(),
    receivedAt: v.number(),
    processedAt: v.optional(v.number()),
  }).index("by_key", ["eventKey"]),

  aiRuns: defineTable({
    userId: v.string(),
    roomId: v.id("rooms"),
    action: v.string(),
    model: v.string(),
    inputTokens: v.optional(v.number()),
    outputTokens: v.optional(v.number()),
    latencyMs: v.optional(v.number()),
    status: v.string(),
    createdAt: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_user", ["userId"]),

  errorLogs: defineTable({
    scope: v.string(),
    message: v.string(),
    createdAt: v.number(),
  }).index("by_created", ["createdAt"]),
});
