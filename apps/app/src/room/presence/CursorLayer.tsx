import { CollaboratorIcon } from "@sketchroom/ui";
import styles from "./cursor-layer.module.css";

/**
 * Remote cursors, drawn by us (docs/04 section 9): arrow + name tag + arcs.
 * The engine's own renderer colours cursors from a hashed hue and ignores
 * `collaborator.color`, so presence is monochrome here and differs by grey
 * step and arrow style instead.
 */

export type CursorStyle = "solid" | "outlined" | "hatched" | "dotted";

export type PresenceUser = {
  id: string;
  name: string;
  /** Pointer position in scene coordinates. */
  x: number;
  y: number;
  style: CursorStyle;
  step: 1 | 2 | 3;
  state: "active" | "idle";
};

export type CanvasView = {
  scrollX: number;
  scrollY: number;
  zoom: number;
  offsetLeft: number;
  offsetTop: number;
};

export function CursorLayer({ users, view }: { users: readonly PresenceUser[]; view: CanvasView }) {
  return (
    <div className={styles.layer} aria-hidden="true">
      {users.map((user) => {
        const left = (user.x + view.scrollX) * view.zoom + view.offsetLeft;
        const top = (user.y + view.scrollY) * view.zoom + view.offsetTop;
        const hatchId = `cursor-hatch-${user.id}`;
        const fill =
          user.style === "solid"
            ? "currentColor"
            : user.style === "hatched"
              ? `url(#${hatchId})`
              : "var(--paper)";
        return (
          <div
            key={user.id}
            className={styles.cursor}
            data-step={user.step}
            data-state={user.state}
            style={{ transform: `translate(${left}px, ${top}px)` }}
          >
            <svg className={styles.pointer} viewBox="0 0 12 15">
              {user.style === "hatched" ? (
                <defs>
                  <pattern id={hatchId} width="2" height="2" patternUnits="userSpaceOnUse">
                    <path d="M0 2 L2 0" stroke="currentColor" strokeWidth="0.6" />
                  </pattern>
                </defs>
              ) : null}
              <path
                d="M1 1 L1 12.4 L4.3 9.5 L6.6 13.8 L8.5 12.9 L6.2 8.7 L10.6 8.1 Z"
                fill={fill}
                stroke={user.style === "solid" || user.style === "hatched" ? "none" : "currentColor"}
                strokeWidth="0.8"
                strokeDasharray={user.style === "dotted" ? "1 1.4" : undefined}
              />
            </svg>
            <span className={styles.tag}>
              <CollaboratorIcon size={10} />
              {user.name}
            </span>
          </div>
        );
      })}
    </div>
  );
}
