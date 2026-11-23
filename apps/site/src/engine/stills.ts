import { renderSceneToSVG } from "./renderer";
import { createDefaultScene } from "./scene";

export function generateSceneStill(t: number, overrides?: { queueCommitted?: boolean }): string {
  const scene = createDefaultScene();
  return renderSceneToSVG(scene, {
    t,
    time: 0,
    queueProgress: t > 0.5 ? 1 : 0.85,
    queueCommitted: overrides?.queueCommitted ?? t >= 0.5,
    commitSettling: 0,
    pulseArcs: true,
    hoveredBlockId: null,
    pointerParallax: { x: 0, y: 0 },
  });
}
