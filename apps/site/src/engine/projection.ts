import type { Point2D, Point3D } from "./types";

const PITCH_ISO = Math.asin(1 / Math.sqrt(3)); // ~35.2644 deg
const PITCH_FLAT = Math.PI / 2; // 90 deg (looking straight down)
const YAW_ISO = Math.PI / 4; // 45 deg
const YAW_FLAT = 0; // 0 deg

export type Camera = {
  cx: number;
  cy: number;
  scale: number;
};

/**
 * Projects a 3D coordinate (x, y, z) into 2D SVG canvas coordinates (sx, sy).
 * t = 0: true 30-degree isometric projection.
 * t = 1: flat top-down 2D canvas view.
 */
export function project(
  point: Point3D,
  t: number,
  camera: Camera,
  heightScale = 1
): Point2D {
  // Clamp t to [0, 1]
  const clampedT = Math.max(0, Math.min(1, t));

  // Interpolate camera angles
  const yaw = YAW_ISO * (1 - clampedT) + YAW_FLAT * clampedT;
  const pitch = PITCH_ISO * (1 - clampedT) + PITCH_FLAT * clampedT;

  // Scale height down to 0 as t approaches 1
  const effectiveZ = point.z * (1 - clampedT) * heightScale;

  // 1. Yaw rotation around Z axis
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const x1 = point.x * cosYaw - point.y * sinYaw;
  const y1 = point.x * sinYaw + point.y * cosYaw;

  // 2. Pitch rotation around X axis (Y points down in SVG, so Z up subtracts)
  const sinPitch = Math.sin(pitch);
  const cosPitch = Math.cos(pitch);
  const sx = x1;
  const sy = y1 * sinPitch - effectiveZ * cosPitch;

  // Scale normalization: at t=0, an isometric unit edge projects to sqrt(2/3).
  // Multiplying by sqrt(3/2) normalizes unit length to 1.0 at both t=0 and t=1.
  const normFactor = Math.sqrt(3 / 2) * (1 - clampedT) + 1.0 * clampedT;
  const s = camera.scale * normFactor;

  return {
    x: camera.cx + sx * s,
    y: camera.cy + sy * s,
  };
}

/**
 * Computes the 2D polygon vertices for a 3D box at given t.
 * Returns top face, left face, and right face points.
 */
export function projectBox(
  box: { x: number; y: number; z: number; w: number; d: number; h: number },
  t: number,
  camera: Camera,
  lift = 0
): {
  top: Point2D[];
  left: Point2D[];
  right: Point2D[];
  flatRect: { x: number; y: number; w: number; h: number };
} {
  const hw = box.w / 2;
  const hd = box.d / 2;
  const baseZ = box.z + lift;
  const topZ = baseZ + box.h;

  // Base corners (z = baseZ)
  const b1 = project({ x: box.x + hw, y: box.y - hd, z: baseZ }, t, camera);
  const b2 = project({ x: box.x + hw, y: box.y + hd, z: baseZ }, t, camera);
  const b3 = project({ x: box.x - hw, y: box.y + hd, z: baseZ }, t, camera);

  // Top corners (z = topZ)
  const t0 = project({ x: box.x - hw, y: box.y - hd, z: topZ }, t, camera);
  const t1 = project({ x: box.x + hw, y: box.y - hd, z: topZ }, t, camera);
  const t2 = project({ x: box.x + hw, y: box.y + hd, z: topZ }, t, camera);
  const t3 = project({ x: box.x - hw, y: box.y + hd, z: topZ }, t, camera);

  // Top face is formed by t0 -> t1 -> t2 -> t3
  const top = [t0, t1, t2, t3];

  // In our yaw/pitch orientation:
  // Front-left face is between c3-c2 and t3-t2 (facing down-left / front)
  // Front-right face is between c2-c1 and t2-t1 (facing down-right / right)
  const left = [t3, t2, b2, b3];
  const right = [t2, t1, b1, b2];

  // Flat 2D rect when t = 1
  const flatCenter = project({ x: box.x, y: box.y, z: 0 }, 1, camera);
  const flatRect = {
    x: flatCenter.x - hw * camera.scale,
    y: flatCenter.y - hd * camera.scale,
    w: box.w * camera.scale,
    h: box.d * camera.scale,
  };

  return { top, left, right, flatRect };
}

/** Formats an array of 2D points into an SVG polygon points string */
export function pointsToString(points: Point2D[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}
