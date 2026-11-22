import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import type { BlockType, SrData } from "@sketchroom/spec";
import { Braces, Database, Globe, ListOrdered, Monitor, Server } from "lucide-react";
import type { CanvasView } from "../room/presence/CursorLayer";
import { BLOCK_TYPE_LABELS } from "./scene";
import styles from "./block-layer.module.css";

export const TYPE_ICONS: Record<BlockType, typeof Server> = {
  service: Server,
  database: Database,
  screen: Monitor,
  api: Braces,
  queue: ListOrdered,
  external: Globe,
};

/**
 * Canvas surfaces drawn in the DOM and scaled with the view: block cards and the
 * sticky-note shadow plane. The layer sits under the engine canvas and ignores
 * pointer events, so the engine element underneath still owns selection,
 * dragging, text editing and connector bindings.
 */
export function BlockLayer({
  elements,
  view,
  links,
}: {
  elements: readonly OrderedExcalidrawElement[];
  view: CanvasView;
  links: Record<string, number>;
}) {
  const cards = elements.filter((element) => {
    const sr = element.customData?.sr as SrData | undefined;
    if (element.isDeleted || !sr) return false;
    if (sr.kind === "block") return true;
    // Sticky notes are rectangles with a bound label; plain text notes stay text.
    return sr.kind === "note" && element.type === "rectangle";
  });

  return (
    <div className={styles.layer} aria-hidden="true">
      {cards.map((element) => {
        const sr = element.customData?.sr as SrData;
        const left = (element.x + view.scrollX) * view.zoom + view.offsetLeft;
        const top = (element.y + view.scrollY) * view.zoom + view.offsetTop;
        const geometry = {
          transform: `translate(${left}px, ${top}px) scale(${view.zoom})`,
          width: element.width,
          height: element.height,
        };
        if (sr.kind === "note") {
          return <div key={element.id} className={styles.note} style={geometry} />;
        }
        const type = sr.type ?? "service";
        const Icon = TYPE_ICONS[type] ?? Server;
        return (
          <div key={element.id} className={styles.block} data-status={sr.status} style={geometry}>
            <span className={styles.tag}>
              <Icon size={12} strokeWidth={1.5} aria-hidden="true" />
              {BLOCK_TYPE_LABELS[type]}
            </span>
            <span className={styles.name}>{sr.name}</span>
            {sr.responsibility ? (
              <span className={styles.responsibility}>{sr.responsibility}</span>
            ) : null}
            <span className={styles.links}>
              {Array.from({ length: Math.min(4, links[element.id] ?? 0) }).map((_, index) => (
                <span key={index} className={styles.link} />
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}
