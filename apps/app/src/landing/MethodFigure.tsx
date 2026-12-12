import { SPEAR_PATH } from "../room/pointer/spear";
import styles from "./landing.module.css";

/**
 * The pinned method figure: a committed plan, then the door a proposal comes
 * through, then the same line committed. The parent section's `data-stage`
 * decides which layer shows, so scrolling drives it without a re-render.
 */
export function MethodFigure() {
  return (
    <svg
      className={styles.methodFigure}
      viewBox="0 0 520 360"
      role="img"
      aria-label="A plan with gateway, billing api and postgres. A jobs queue arrives dashed as a proposal, then becomes solid when committed."
    >
      <g>
        <path className={styles.wire} d="M146 67 H195" />
        <circle className={styles.terminal} cx="146" cy="67" r="3" />
        <circle className={styles.terminal} cx="195" cy="67" r="3" />
      </g>

      <g>
        <path className={styles.wire} d="M325 67 H374" />
        <circle className={styles.terminal} cx="325" cy="67" r="3" />
        <circle className={styles.terminal} cx="374" cy="67" r="3" />
      </g>

      <g transform="translate(16 36)">
        <rect className={styles.card} width="130" height="62" rx="8" />
        <text className={styles.kind} x="12" y="21">
          SERVICE
        </text>
        <text className={styles.name} x="12" y="43">
          gateway
        </text>
      </g>
      <g transform="translate(195 36)">
        <rect className={styles.card} width="130" height="62" rx="8" />
        <text className={styles.kind} x="12" y="21">
          API
        </text>
        <text className={styles.name} x="12" y="43">
          billing api
        </text>
      </g>
      <g transform="translate(374 36)">
        <rect className={styles.card} width="130" height="62" rx="8" />
        <text className={styles.kind} x="12" y="21">
          DATABASE
        </text>
        <text className={styles.name} x="12" y="43">
          postgres
        </text>
      </g>

      <g className={styles.figGhost}>
        <g>
          <path className={styles.wireGhost} d="M260 98 V214" />
          <circle className={styles.terminal} cx="260" cy="98" r="3" />
          <rect className={styles.wireLabel} x="266" y="146" width="40" height="18" rx="9" />
          <text className={styles.wireText} x="286" y="159" textAnchor="middle">
            emits
          </text>
        </g>
        <g transform="translate(195 214)">
        <rect className={styles.cardGhost} width="130" height="62" rx="8" />
        <text className={styles.kind} x="12" y="21">
          QUEUE
        </text>
        <text className={styles.name} x="12" y="43">
          jobs
        </text>
        <g transform="translate(72 40)">
          <rect className={styles.ghostTag} width="52" height="16" rx="8" />
          <text className={styles.ghostTagText} x="26" y="11" textAnchor="middle">
            PROPOSED
          </text>
        </g>
        <g transform="translate(112 74)">
          <path className={styles.spear} d={SPEAR_PATH} />
          <rect className={styles.presenceTag} x="16" y="4" width="26" height="18" rx="9" />
          <text className={styles.presenceText} x="29" y="16.5" textAnchor="middle">
            AI
          </text>
        </g>
        </g>
      </g>

      <g className={styles.figSolid}>
        <g>
          <path className={styles.wire} d="M260 98 V214" />
          <circle className={styles.terminal} cx="260" cy="98" r="3" />
          <rect className={styles.wireLabel} x="266" y="146" width="40" height="18" rx="9" />
          <text className={styles.wireText} x="286" y="159" textAnchor="middle">
            emits
          </text>
        </g>
        <g transform="translate(195 214)">
          <rect className={styles.card} width="130" height="62" rx="8" />
          <text className={styles.kind} x="12" y="21">
            QUEUE
          </text>
          <text className={styles.name} x="12" y="43">
            jobs
          </text>
          <g transform="translate(96 14)">
            <circle className={styles.checkRing} cx="10" cy="10" r="10" />
            <path className={styles.checkMark} d="M5.5 10.2 L8.6 13.2 L14.8 6.8" />
          </g>
        </g>
      </g>
    </svg>
  );
}
