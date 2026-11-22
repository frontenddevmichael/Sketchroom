import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { BlockType, SrData } from "@sketchroom/spec";
import { Braces, Database, Globe, ListOrdered, Monitor, Server } from "lucide-react";
import type { CanvasView } from "../room/presence/CursorLayer";
import { BLOCK_TYPE_LABELS } from "./scene";
import styles from "./block-layer.module.css";

const TYPE_ICONS: Record<BlockType, typeof Server> = {
  service: Server,
  database: Database,
  screen: Monitor,
  api: Braces,
  queue: ListOrdered,
  external: Globe,
};

/**
 * Block cards, drawn in the DOM and scaled with the canvas so typography, the
 * type tile and the hairline card stay exact in both themes. The layer sits
 * under the engine canvas and ignores pointer events, so the transparent element
 * underneath still owns selection, dragging and connector bindings.
 */
export function BlockLayer({
  elements,
  view,
}: {
  elements: readonly OrderedExcalidrawElement[];
  view: CanvasView;
}) {
  const blocks = elements.filter((element) => {
    const sr = element.customData?.sr as SrData | undefined;
    return !element.isDeleted && sr?.kind === "block";
  });

  return (
    <div className={styles.layer} aria-hidden="true">
      {blocks.map((element) => {
        const sr = element.customData?.sr as SrData;
        const type = sr.type ?? "service";
        const Icon = TYPE_ICONS[type] ?? Server;
        const left = (element.x + view.scrollX) * view.zoom + view.offsetLeft;
        const top = (element.y + view.scrollY) * view.zoom + view.offsetTop;
        return (
          <div
            key={element.id}
            className={styles.block}
            data-status={sr.status}
            style={{
              transform: `translate(${left}px, ${top}px) scale(${view.zoom})`,
              width: element.width,
              height: element.height,
            }}
          >
            <span className={styles.tag}>
              <Icon size={12} strokeWidth={1.5} aria-hidden="true" />
              {BLOCK_TYPE_LABELS[type]}
            </span>
            <span className={styles.name}>{sr.name}</span>
            {sr.responsibility ? (
              <span className={styles.responsibility}>{sr.responsibility}</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
