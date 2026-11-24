import { z } from "zod";

/** Structure stored on an Excalidraw element under `customData.sr`. */
export const BLOCK_TYPES = [
  "service",
  "database",
  "screen",
  "api",
  "queue",
  "external",
] as const;

export const RELATIONS = ["calls", "reads", "writes", "emits", "depends"] as const;

export const SR_KINDS = ["block", "connector", "note", "frame"] as const;

export const blockTypeSchema = z.enum(BLOCK_TYPES);

/** A person-chosen paint value: hex or `transparent`, never a token name. */
export const paintValueSchema = z
  .string()
  .regex(/^(#[0-9a-fA-F]{3,8}|transparent)$/, "Use a hex colour or transparent.");

export const paintSchema = z
  .object({
    stroke: paintValueSchema.optional(),
    fill: paintValueSchema.optional(),
  })
  .strict();

/** Presentation choices for an element's card. Never read by the compiler. */
export const ELEMENT_ALIGN = ["left", "center", "right"] as const;

export const styleSchema = z
  .object({
    /** Corner radius in CSS pixels: fluid, so a slider can set it. */
    radius: z.number().min(0).max(40).optional(),
    /** Border width in CSS pixels. Zero means the shadow carries the edge. */
    border: z.number().min(0).max(8).optional(),
    /** Card text size in CSS pixels. */
    textSize: z.number().min(8).max(48).optional(),
    /** Font weight, 300 to 700. */
    textWeight: z.number().min(300).max(700).optional(),
    align: z.enum(ELEMENT_ALIGN).optional(),
    opacity: z.number().min(0.2).max(1).optional(),
    shadow: z.boolean().optional(),
  })
  .strict();
export const relationSchema = z.enum(RELATIONS);
export const statusSchema = z.enum(["committed", "proposed"]);

export const srSchema = z
  .object({
    v: z.literal(1),
    kind: z.enum(SR_KINDS),
    type: blockTypeSchema.optional(),
    name: z.string().max(120).optional(),
    responsibility: z.string().max(1000).optional(),
    notes: z.string().max(2000).optional(),
    owner: z.string().max(120).optional(),
    links: z.array(z.string().max(500)).max(20).optional(),
    status: statusSchema,
    proposalId: z.string().max(64).optional(),
    rel: relationSchema.optional(),
    // Presentation only: the compiler never reads these, so styling cannot
    // change what an agent is told to build.
    paint: paintSchema.optional(),
    style: styleSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.kind === "block" && !value.type) {
      ctx.addIssue({
        code: "custom",
        path: ["type"],
        message: "A block needs a type.",
      });
    }
    if (value.kind === "connector" && !value.rel) {
      ctx.addIssue({
        code: "custom",
        path: ["rel"],
        message: "A connector needs a relationship.",
      });
    }
    if (value.status === "proposed" && !value.proposalId) {
      ctx.addIssue({
        code: "custom",
        path: ["proposalId"],
        message: "A proposed item must belong to a proposal.",
      });
    }
  });

export type SrData = z.infer<typeof srSchema>;
export type SrStyle = z.infer<typeof styleSchema>;
export type BlockType = z.infer<typeof blockTypeSchema>;
export type Relation = z.infer<typeof relationSchema>;

/**
 * The subset of an Excalidraw element the compiler reads.
 * Connector ends come from Excalidraw's bindings; `start`/`end` are accepted
 * for fixtures and tests without requiring the full element shape.
 */
export type SrElement = {
  id: string;
  isDeleted?: boolean;
  start?: string | null;
  end?: string | null;
  startBinding?: { elementId: string } | null;
  endBinding?: { elementId: string } | null;
  customData?: { sr?: unknown } | null;
};
