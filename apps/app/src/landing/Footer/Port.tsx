import { useEffect, useRef, type CSSProperties } from "react";
import styles from "./Port.module.css";
import { LOOP_SECONDS } from "./port.data";

const BOX = 34;
const BOX_H = 24;

/** One container: a block laid on its side, two ribs, no shadow. */
function Box({ x, y, ghost }: { x: number; y: number; ghost?: boolean }) {
  return (
    <g>
      <rect
        className={ghost ? styles.boxGhost : styles.box}
        x={x}
        y={y}
        width={BOX}
        height={BOX_H}
        rx={2}
      />
      <line className={styles.rib} x1={x + 11} y1={y + 4} x2={x + 11} y2={y + BOX_H - 4} />
      <line className={styles.rib} x1={x + 23} y1={y + 4} x2={x + 23} y2={y + BOX_H - 4} />
    </g>
  );
}

/** The boom is a lattice: two chords and a zigzag, so it reads as a crane. */
function Lattice({ x1, x2 }: { x1: number; x2: number }) {
  const runs = Math.floor((x2 - x1) / 40);
  return (
    <g>
      <line className={styles.chord} x1={x1} y1="96" x2={x2} y2="96" />
      <line className={styles.chord} x1={x1} y1="106" x2={x2} y2="106" />
      {Array.from({ length: runs }, (_, i) => {
        const x = x1 + i * 40;
        return (
          <line
            key={i}
            className={styles.web}
            x1={x}
            y1={i % 2 === 0 ? 96 : 106}
            x2={x + 40}
            y2={i % 2 === 0 ? 106 : 96}
          />
        );
      })}
    </g>
  );
}

/** A portal crane: lattice boom, A-frame stays, two legs, a house and a trolley. */
function Crane({
  legA,
  legB,
  boomStart,
  boomEnd,
  trolleyClass,
  hoistClass,
  cableClass,
  presence,
  children,
}: {
  legA: number;
  legB: number;
  boomStart: number;
  boomEnd: number;
  trolleyClass: string | undefined;
  hoistClass: string | undefined;
  cableClass: string | undefined;
  presence?: boolean;
  children?: React.ReactNode;
}) {
  const apex = (legA + legB) / 2 + 7;
  const houseX = legB + 4;
  return (
    <g className={styles.crane}>
      <Lattice x1={boomStart} x2={boomEnd} />
      <rect className={styles.counter} x={boomEnd - 18} y="88" width="18" height="26" />
      <line className={styles.stay} x1={legA + 3} y1="110" x2={apex} y2="46" />
      <line className={styles.stay} x1={legB + 3} y1="110" x2={apex} y2="46" />
      <line className={styles.stay} x1={apex} y1="46" x2={houseX + 28} y2="88" />
      <rect className={styles.leg} x={legA} y="110" width="7" height="140" />
      <rect className={styles.leg} x={legB} y="110" width="7" height="140" />
      <rect className={styles.portal} x={legA} y="196" width={legB - legA + 7} height="6" />
      <rect className={styles.foot} x={legA - 10} y="244" width="27" height="6" />
      <rect className={styles.foot} x={legB - 10} y="244" width="27" height="6" />
      <rect className={styles.house} x={houseX} y="66" width="56" height="30" />
      {presence ? (
        <g className={styles.presence}>
          <path d={`M${houseX + 20} 52 a 12 12 0 0 1 24 0`} />
          <path d={`M${houseX + 26} 52 a 6 6 0 0 1 12 0`} />
        </g>
      ) : null}

      <g className={trolleyClass}>
        <rect className={styles.trolley} x="-15" y="106" width="30" height="9" />
        <rect className={cableClass} x="-1" y="115" width="2" height="69" />
        <g className={hoistClass}>
          <rect className={styles.spreader} x="-19" y="184" width="38" height="6" />
          {children}
        </g>
      </g>
    </g>
  );
}

/**
 * The footer scene: a working port on the quay line. One crane lifts a dashed
 * container off the ship and sets it down solid on the quay; the second sweeps
 * empty. Motion pauses when the footer is off screen.
 */
export function Port() {
  const sceneRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = sceneRef.current;
    if (!node) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          node.dataset.paused = String(!entry.isIntersecting);
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={styles.scene}
      ref={sceneRef}
      style={{ "--T": `${LOOP_SECONDS}s` } as CSSProperties}
    >
      <svg
        className={styles.drawing}
        viewBox="0 40 1200 300"
        preserveAspectRatio="xMinYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        {/* the quay wall and water, behind everything that stands on the quay */}
        <rect className={styles.wall} x="0" y="250" width="1200" height="36" />
        <line className={styles.quay} x1="0" y1="250" x2="1200" y2="250" />

        {/* yard stacks, behind the cranes */}
        <Box x={540} y={226} />
        <Box x={576} y={226} />
        <Box x={612} y={226} />
        <Box x={540} y={202} />
        <Box x={576} y={202} />
        <g className={styles.yardTop}>
          <Box x={540} y={178} />
        </g>
        <Box x={650} y={226} />
        <Box x={650} y={202} />
        <Box x={900} y={226} />
        <Box x={936} y={226} />
        <Box x={972} y={226} />
        <Box x={900} y={202} />
        <Box x={1008} y={226} ghost />

        {/* crane A: works the ship, then the quay */}
        <Crane
          legA={320}
          legB={430}
          boomStart={140}
          boomEnd={560}
          trolleyClass={styles.trolleyA}
          hoistClass={styles.hoistA}
          cableClass={styles.cable}
          presence
        >
          <g className={styles.hangingDashed}>
            <Box x={-17} y={190} ghost />
          </g>
          <g className={styles.hangingSolid}>
            <Box x={-17} y={190} />
          </g>
        </Crane>

        {/* crane B: a jib crane, idling over the yard */}
        <g className={styles.crane}>
          <rect className={styles.leg} x="812" y="90" width="8" height="154" />
          <rect className={styles.foot} x="790" y="244" width="52" height="6" />
          <rect className={styles.house} x="790" y="118" width="44" height="26" />
          <line className={styles.stay} x1="812" y1="90" x2="822" y2="58" />
          <line className={styles.stay} x1="820" y1="90" x2="822" y2="58" />
          <line className={styles.stay} x1="812" y1="90" x2="870" y2="86" />
          <rect className={styles.counter} x="866" y="78" width="18" height="18" />
          <line className={styles.chord} x1="820" y1="96" x2="700" y2="136" />
          <line className={styles.chord} x1="820" y1="106" x2="700" y2="146" />
          <line className={styles.web} x1="820" y1="96" x2="700" y2="146" />
          <line className={styles.stay} x1="822" y1="58" x2="700" y2="140" />
          <rect className={styles.cableJib} x="699" y="146" width="2" height="44" />
          <g className={styles.hookJib}>
            <rect className={styles.spreader} x="686" y="190" width="28" height="5" />
            <Box x={683} y={196} />
          </g>
        </g>

        {/* the ship, in front of the quay wall */}
        <g className={styles.ship}>
          <path className={styles.hull} d="M20 286 L300 286 L286 214 L88 214 Z" />
          <line className={styles.deck} x1="88" y1="214" x2="286" y2="214" />
          <line className={styles.hullLine} x1="48" y1="266" x2="294" y2="266" />
          <rect className={styles.bridge} x="246" y="160" width="40" height="54" />
          <line className={styles.bridgeGlass} x1="251" y1="170" x2="281" y2="170" />
          <line className={styles.bridgeGlass} x1="251" y1="178" x2="281" y2="178" />
          <Box x={48} y={190} />
          <Box x={84} y={190} />
          <Box x={120} y={190} />
          <Box x={156} y={190} />
          <g className={styles.shipSlot}>
            <Box x={184} y={190} ghost />
          </g>
          <Box x={48} y={166} />
          <Box x={84} y={166} />
          <Box x={120} y={166} />
        </g>

        {/* the water, in front of the wall */}
        <line className={styles.wallBase} x1="0" y1="286" x2="1200" y2="286" />
        <line className={styles.water} x1="0" y1="302" x2="1200" y2="302" />
        <line className={styles.water} x1="0" y1="318" x2="1200" y2="318" />
        <line className={styles.water} x1="0" y1="334" x2="1200" y2="334" />
      </svg>
    </div>
  );
}
