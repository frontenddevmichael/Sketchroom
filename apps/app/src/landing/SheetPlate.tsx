import { SPEAR_PATH } from "../room/pointer/spear";
import styles from "./landing.module.css";

/**
 * The hero plate: a real fragment of the sheet, not a stock screenshot. Solid
 * ink is committed, the dashed queue is proposed; the landing's try-it control
 * commits it and every weight follows. The queue wire and card keep one node
 * each and morph their dash, so the commit reads as a settle, not a swap.
 */
export function SheetPlate({ committed }: { committed: boolean }) {
  return (
    <svg
      className={styles.plateFigure}
      viewBox="0 0 620 340"
      role="img"
      aria-label={`Planning sheet. The gateway calls the billing api, which writes to postgres. The jobs queue is ${
        committed ? "committed, so its wire is solid" : "proposed, so its card and wire are dashed"
      }.`}
    >
      <g>
        <path className={styles.plateWire} d="M150 75 H250" />
        <circle className={styles.plateTerminal} cx="150" cy="75" r="3" />
        <circle className={styles.plateTerminal} cx="250" cy="75" r="3" />
        <g>
          <rect className={styles.plateLabel} x="175" y="66" width="50" height="18" rx="9" />
          <text className={styles.plateLabelText} x="200" y="79" textAnchor="middle">
            calls
          </text>
        </g>
      </g>

      <g>
        <path className={styles.plateWire} d="M380 75 H480" />
        <circle className={styles.plateTerminal} cx="380" cy="75" r="3" />
        <circle className={styles.plateTerminal} cx="480" cy="75" r="3" />
        <g>
          <rect className={styles.plateLabel} x="405" y="66" width="50" height="18" rx="9" />
          <text className={styles.plateLabelText} x="430" y="79" textAnchor="middle">
            writes
          </text>
        </g>
      </g>

      <g>
        <path className={styles.plateWire} data-ghost={!committed} d="M315 108 V228" />
        <circle className={styles.plateTerminal} cx="315" cy="108" r="3" />
        <circle className={styles.plateTerminal} cx="315" cy="228" r="3" />
        <g>
          <rect className={styles.plateLabel} x="321" y="159" width="40" height="18" rx="9" />
          <text className={styles.plateLabelText} x="341" y="172" textAnchor="middle">
            emits
          </text>
        </g>
      </g>

      <g transform="translate(20 42)">
        <rect className={styles.plateCard} width="130" height="66" rx="8" />
        <text className={styles.plateKind} x="12" y="22">
          SERVICE
        </text>
        <text className={styles.plateName} x="12" y="45">
          gateway
        </text>
      </g>

      <g transform="translate(250 42)">
        <rect className={styles.plateCard} width="130" height="66" rx="8" />
        <text className={styles.plateKind} x="12" y="22">
          API
        </text>
        <text className={styles.plateName} x="12" y="45">
          billing api
        </text>
      </g>

      <g transform="translate(480 42)">
        <rect className={styles.plateCard} width="130" height="66" rx="8" />
        <text className={styles.plateKind} x="12" y="22">
          DATABASE
        </text>
        <text className={styles.plateName} x="12" y="45">
          postgres
        </text>
      </g>

      <g transform="translate(250 228)">
        <rect className={styles.plateCard} data-ghost={!committed} width="130" height="66" rx="8" />
        <text className={styles.plateKind} x="12" y="22">
          QUEUE
        </text>
        <text className={styles.plateName} x="12" y="45">
          jobs
        </text>
        {committed ? null : (
          <g transform="translate(72 43)">
            <rect className={styles.plateTag} width="52" height="16" rx="8" />
            <text className={styles.plateTagText} x="26" y="11.5" textAnchor="middle">
              PROPOSED
            </text>
          </g>
        )}
      </g>

      <g transform="translate(452 208)">
        <path className={styles.plateSpear} d={SPEAR_PATH} />
        <rect className={styles.platePresence} x="16" y="6" width="62" height="18" rx="9" />
        <text className={styles.platePresenceText} x="47" y="18.5" textAnchor="middle">
          AMARA
        </text>
      </g>

      <g transform="translate(96 296)">
        <path className={styles.plateSpear} d={SPEAR_PATH} />
        <rect className={styles.platePresence} x="16" y="6" width="34" height="18" rx="9" />
        <text className={styles.platePresenceText} x="33" y="18.5" textAnchor="middle">
          YOU
        </text>
      </g>
    </svg>
  );
}
