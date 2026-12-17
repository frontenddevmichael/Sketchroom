/**
 * Three.js version of the Sketchroom cube, adapted from CubeLogo3D.jsx:
 * an orthographic camera at (10, 10, 10) framed on the logo angle, a thin
 * line cube, an invisible depth-only body that hides the back edges, one
 * dashed vertical edge and a solid dot at its bottom. Drag to rotate with
 * inertia (fine pointers only, so touch scrolling never gets trapped).
 *
 * The SVG mark inside Cube.astro is the no-JS / reduced-motion / no-WebGL
 * fallback and is hidden once the WebGL canvas is live.
 */
import * as THREE from "three";

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function cubeSpeed(mount: HTMLElement): number {
  const raw = parseFloat(getComputedStyle(mount).getPropertyValue("--cube-period"));
  const period = Number.isFinite(raw) && raw > 0 ? raw : 22;
  return (Math.PI * 2) / period;
}

export function mountCube(wrapper: HTMLElement): (() => void) | undefined {
  const mount = wrapper.querySelector<HTMLElement>("[data-cube-mount]");
  if (!mount || prefersReducedMotion()) return undefined;
  if (wrapper.offsetWidth === 0 || wrapper.offsetHeight === 0) return undefined;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return undefined;
  }

  const interactive =
    wrapper.dataset.cubeInteractive === "true" && window.matchMedia("(pointer: fine)").matches;

  // supersample (at least 2x, up to 3x) so thin lines stay sharp on any screen
  renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 2), 3));
  renderer.domElement.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;display:block;";
  if (interactive) renderer.domElement.style.touchAction = "none";
  mount.appendChild(renderer.domElement);
  wrapper.classList.add("has-webgl");

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 50);
  camera.position.set(10, 10, 10);
  camera.lookAt(0, 0, 0);

  const resize = () => {
    const w = mount.clientWidth || 1;
    const h = mount.clientHeight || 1;
    const aspect = w / h;
    const half = 1.95; // tight fit: cube fills the frame in every orientation
    const hx = aspect >= 1 ? half * aspect : half;
    const hy = aspect >= 1 ? half : half / aspect;
    camera.left = -hx;
    camera.right = hx;
    camera.top = hy;
    camera.bottom = -hy;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(mount);

  // colour comes from the CSS token (the .cube rule sets `color: var(--site-ink)`)
  const inkColor = getComputedStyle(mount).color;

  // ---- build the logo ----
  const ink = new THREE.MeshBasicMaterial({ color: inkColor });
  const hider = new THREE.MeshBasicMaterial({ colorWrite: false }); // depth-only
  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const group = new THREE.Group();
  group.rotation.order = "YXZ";
  scene.add(group);

  // invisible body: hides the back edges so it reads like the flat logo
  const body = new THREE.Mesh(track(new THREE.BoxGeometry(1.98, 1.98, 1.98)), hider);
  body.renderOrder = -1;
  group.add(body);

  const edgeGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 2, 12));
  const corners: THREE.Vector3[] = [];
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) corners.push(new THREE.Vector3(x, y, z));

  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 8; i++) {
    for (let j = i + 1; j < 8; j++) {
      const a = corners[i]!;
      const b = corners[j]!;
      const differing = (a.x !== b.x ? 1 : 0) + (a.y !== b.y ? 1 : 0) + (a.z !== b.z ? 1 : 0);
      if (differing !== 1) continue; // only true cube edges
      // the dotted edge (x = -1, z = +1) is drawn as dashes below
      if (a.x === -1 && b.x === -1 && a.z === 1 && b.z === 1) continue;
      const m = new THREE.Mesh(edgeGeo, ink);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
      group.add(m);
    }
  }

  // round joints so corners are clean, not notched
  const jointGeo = track(new THREE.SphereGeometry(0.03, 12, 12));
  corners.forEach((c) => {
    if (c.x === -1 && c.y === -1 && c.z === 1) return; // the big dot lives here
    const j = new THREE.Mesh(jointGeo, ink);
    j.position.copy(c);
    group.add(j);
  });

  // dashed vertical edge, top to bottom (dashes read better than tiny dots in 3D)
  const DASH = 0.16; // dash length
  const STEP = 0.26; // dash + gap
  const dashGeo = track(new THREE.CylinderGeometry(0.03, 0.03, DASH, 12));
  for (let top = 1; top - DASH >= -0.74; top -= STEP) {
    const d = new THREE.Mesh(dashGeo, ink);
    d.position.set(-1, top - DASH / 2, 1);
    group.add(d);
  }
  // the solid dot at the bottom of the dashed edge
  const bigDot = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 48, 48)), ink);
  bigDot.position.set(-1, -1, 1);
  group.add(bigDot);

  // ---- interaction: drag to rotate, with inertia ----
  const autoSpeed = cubeSpeed(mount);
  let yaw = 0;
  let pitch = 0;
  let velYaw = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const onDown = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    renderer.domElement.setPointerCapture?.(e.pointerId);
    renderer.domElement.style.cursor = "grabbing";
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw += dx * 0.012;
    pitch = Math.max(-1.1, Math.min(1.1, pitch + dy * 0.01));
    velYaw = dx * 0.012 * 60; // rad/s, used for the throw after release
  };
  const onUp = (e: PointerEvent) => {
    dragging = false;
    renderer.domElement.releasePointerCapture?.(e.pointerId);
    if (interactive) renderer.domElement.style.cursor = "grab";
  };

  if (interactive) {
    const el = renderer.domElement;
    el.style.cursor = "grab";
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  }

  // stop rendering while the cube is off screen
  let onScreen = true;
  const io = new IntersectionObserver(
    (entries) => {
      onScreen = entries[0]?.isIntersecting ?? true;
    },
    { rootMargin: "10% 0%" },
  );
  io.observe(wrapper);

  // ---- loop ----
  let last = performance.now();
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!onScreen) return;
    if (!dragging) {
      yaw += (autoSpeed + velYaw) * dt;
      velYaw *= Math.pow(0.04, dt); // inertia fades out
      pitch += (0 - pitch) * Math.min(1, dt * 3); // ease back to the logo's angle
    }
    group.rotation.set(pitch, yaw, 0);
    renderer.render(scene, camera);
  };
  tick();

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    const el = renderer.domElement;
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onUp);
    geos.forEach((g) => g.dispose());
    ink.dispose();
    hider.dispose();
    renderer.dispose();
    if (el.parentNode === mount) mount.removeChild(el);
    wrapper.classList.remove("has-webgl");
  };
}
