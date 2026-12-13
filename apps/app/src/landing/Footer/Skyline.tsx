import type { CSSProperties } from "react";
import { ArcsIcon } from "@sketchroom/ui";
import styles from "./Skyline.module.css";
import { TOWERS, type Tower } from "./skyline.data";

function Layers({ filled }: { filled?: boolean }) {
  return (
    <>
      <span className={styles.ink} />
      {filled ? <span className={styles.fill} /> : null}
    </>
  );
}

function Crown({ crown, antenna, filled }: {
  crown: NonNullable<Tower["crown"]>;
  antenna?: boolean;
  filled?: boolean;
}) {
  return (
    <span
      className={styles.crown}
      style={
        {
          "--cw": crown.w,
          "--ch": crown.h,
          "--ca": crown.align === "start" ? "0" : "auto",
          "--cb": crown.align === "end" ? "0" : "auto",
        } as CSSProperties
      }
    >
      <Layers filled={filled} />
      {antenna ? <span className={styles.antenna} /> : null}
    </span>
  );
}

export function Skyline() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.row}>
        {TOWERS.map((tower, i) => (
          <div
            key={tower.key}
            className={styles.tower}
            data-tier={tower.tier}
            data-fill={tower.decided ? "true" : undefined}
            style={{ "--w": tower.w, "--h": tower.h, "--i": i } as CSSProperties}
          >
            <Layers filled={tower.decided} />
            <span className={styles.floors}>
              {Array.from({ length: tower.floors }, (_, floor) => (
                <i key={floor} className={styles.floor} />
              ))}
            </span>
            <span className={styles.tag}>{tower.tag}</span>
            {tower.presence ? (
              <span className={styles.presence} style={{ "--p": tower.drift } as CSSProperties}>
                <ArcsIcon size={26} />
              </span>
            ) : null}
            {tower.crown ? (
              <Crown crown={tower.crown} antenna={tower.antenna} filled={tower.decided} />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
