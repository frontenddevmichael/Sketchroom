import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { Id } from "../../../../convex/_generated/dataModel";

/**
 * What the room route hands the canvas: the room's identity, the caller's role,
 * and the scene it already loaded. Keeping this a plain value means the canvas
 * never queries Convex to find out which room it is in.
 */
export type RoomContext = {
  id: Id<"rooms">;
  name: string;
  role: "owner" | "editor" | "viewer";
  initialElements: readonly OrderedExcalidrawElement[];
  /** Highest server `updatedAt` in the load, the start of the live window. */
  lastUpdated: number;
};
