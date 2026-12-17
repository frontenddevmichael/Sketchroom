/**
 * Landing interactions. The live canvas card frames the product's real canvas
 * (apps/app/embed.html) and mirrors the proposal status it reports back.
 * Motion is scroll-linked: pinned statement letter reveal, hand-drawn road
 * path for the workflow cube, section scrub progress, Three.js cube marks,
 * and sticky footer underlay reveal.
 */
import { mountCube } from "./cube";

type DemoStatus = "open" | "accepted" | "dismissed";
type DemoAction = "accept" | "dismiss" | "reset";

const SVG_NS = "http://www.w3.org/2000/svg";

const COPY: Record<DemoStatus, string> = {
  open: "Copilot suggests an Idempotency Queue between the gateway and the ledger.",
  accepted: "Suggestion accepted. Idempotency Queue is now committed, solid on the canvas.",
  dismissed: "Suggestion dismissed. The canvas is unchanged.",
};

type EmbedMessage =
  | { source: "sketchroom-embed"; type: "status"; status: DemoStatus }
  | { source: "sketchroom-embed"; type: "release" };

function isEmbedMessage(value: unknown): value is EmbedMessage {
  if (typeof value !== "object" || value === null) return false;
  const message = value as Record<string, unknown>;
  return message.source === "sketchroom-embed" && typeof message.type === "string";
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function makeButton(label: string, action: DemoAction, tone: "ghost" | "ink"): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `live__btn live__btn--${tone}`;
  button.dataset.liveAction = action;
  button.textContent = label;
  return button;
}

function actionsFor(status: DemoStatus): HTMLButtonElement[] {
  if (status === "open") {
    return [
      makeButton("Dismiss", "dismiss", "ghost"),
      makeButton("Accept suggestion", "accept", "ink"),
    ];
  }
  return [makeButton("Reset demo", "reset", "ghost")];
}

function setupLiveDemo(root: HTMLElement) {
  const frame = root.querySelector<HTMLIFrameElement>("[data-live-frame]");
  const card = root.closest<HTMLElement>(".live__card");
  const note = card?.querySelector<HTMLElement>("[data-live-note]");
  const actions = card?.querySelector<HTMLElement>("[data-live-actions]");
  const shield = root.querySelector<HTMLButtonElement>("[data-live-activate]");
  if (!frame || !note || !actions) return;

  let targetOrigin = "";
  try {
    targetOrigin = new URL(frame.src, window.location.href).origin;
  } catch {
    return;
  }

  let status: DemoStatus = "open";

  const render = (next: DemoStatus) => {
    status = next;
    note.textContent = COPY[status];
    actions.replaceChildren(...actionsFor(status));
  };

  const send = (action: DemoAction) => {
    frame.contentWindow?.postMessage(
      { source: "sketchroom-site", type: "proposal", action },
      targetOrigin,
    );
  };

  actions.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>(
      "[data-live-action]",
    );
    if (!button) return;
    const action = button.dataset.liveAction as DemoAction | undefined;
    if (!action) return;
    if (status !== "open" && action !== "reset") return;
    send(action);
  });

  window.addEventListener("message", (event) => {
    if (event.origin !== targetOrigin) return;
    if (event.source !== frame.contentWindow) return;
    if (!isEmbedMessage(event.data)) return;
    if (event.data.type === "status") {
      render(event.data.status);
    } else if (event.data.type === "release") {
      delete root.dataset.active;
    }
  });

  shield?.addEventListener("click", () => {
    root.dataset.active = "true";
    frame.focus();
  });

  // Once the pointer leaves the canvas, the shield comes back so the page can
  // scroll again without the wheel getting trapped in the iframe.
  root.addEventListener("pointerleave", () => {
    if (!root.dataset.active) return;
    delete root.dataset.active;
    frame.contentWindow?.postMessage(
      { source: "sketchroom-site", type: "release" },
      targetOrigin,
    );
  });
}

/**
 * The nav mark toggles the "Jump to" panel. Hovering the notch never swaps
 * it out, so Product, Canvas, Log in and Start sketching keep working with a
 * pointer. Click, tap, Enter or Space on the mark opens the panel; a click
 * outside or Escape closes it.
 */
function setupNav() {
  const dock = document.querySelector<HTMLElement>(".site-nav__dock");
  const mark = dock?.querySelector<HTMLElement>(".site-nav__mark");
  if (!dock || !mark) return;

  const close = () => delete dock.dataset.open;

  mark.addEventListener("click", (event) => {
    event.preventDefault();
    if (dock.dataset.open) close();
    else dock.dataset.open = "true";
  });
  document.addEventListener("pointerdown", (event) => {
    if (!dock.contains(event.target as Node | null)) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const active = document.activeElement;
    const focusInPanel = active instanceof HTMLElement && active.closest(".site-nav__open") !== null;
    if (!dock.dataset.open && !focusInPanel) return;
    close();
    if (active instanceof HTMLElement && dock.contains(active)) active.blur();
    mark.focus();
  });
  dock.addEventListener("focusout", (event) => {
    const next = event.relatedTarget as Node | null;
    if (next && !dock.contains(next)) close();
  });
}

/** Mount the WebGL cube wherever the SVG fallback has a [data-cube] wrapper. */
function setupCubes() {
  document
    .querySelectorAll<HTMLElement>("[data-cube]")
    .forEach((cube) => mountCube(cube));
}

/**
 * Scroll-linked scrub. Each [data-scrub] section gets --sp (0..1) and --out
 * (0..1). Each [data-pin-scrub] section stays pinned while its inner runway
 * scrolls from 0 to 1, driving --sp (pin progress) and --enter (approach).
 */
function setupScrub() {
  const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-scrub]"));
  const pinned = Array.from(document.querySelectorAll<HTMLElement>("[data-pin-scrub]"));
  const items = Array.from(document.querySelectorAll<HTMLElement>("[data-scrub-item]"));
  if (sections.length === 0 && pinned.length === 0 && items.length === 0) return;

  let queued = false;
  const update = () => {
    queued = false;
    const vh = window.innerHeight || 1;

    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      const start = parseFloat(section.dataset.scrubStart ?? "0.92");
      const end = parseFloat(section.dataset.scrubEnd ?? "0.38");
      const span = Math.max(start - end, 0.01);
      const sp = clamp01((vh * start - rect.top) / (vh * span));
      section.style.setProperty("--sp", sp.toFixed(4));
      const out = clamp01(-rect.top / Math.max(rect.height * 0.85, 1));
      section.style.setProperty("--out", out.toFixed(4));
    }

    for (const section of pinned) {
      const rect = section.getBoundingClientRect();
      const enter = clamp01((vh * 0.72 - rect.top) / (vh * 0.62));
      section.style.setProperty("--enter", enter.toFixed(4));
      const runway = section.offsetHeight - vh;
      const sp =
        runway > 16
          ? clamp01(-rect.top / runway)
          : clamp01((vh * 0.85 - rect.top) / (vh * 0.55));
      section.style.setProperty("--sp", sp.toFixed(4));
    }

    for (const el of items) {
      const rect = el.getBoundingClientRect();
      const sp = clamp01((vh * 0.92 - rect.top) / (vh * 0.48));
      el.style.setProperty("--sp", sp.toFixed(4));
    }
  };

  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("load", update, { once: true });
  update();
}

type Pt = { x: number; y: number };

type RoadGeometry = {
  centerPath: SVGPathElement;
  totalLen: number;
  inkCurbs: Array<{ path: SVGPathElement; len: number }>;
  milestones: SVGGElement[];
  stationFractions: number[];
};

function smoothRoadD(points: Pt[]): string {
  if (points.length < 2) return "";
  let d = `M ${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const dy = b.y - a.y;
    const c1x = a.x;
    const c1y = a.y + dy * 0.48;
    const c2x = b.x;
    const c2y = b.y - dy * 0.48;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  return d;
}

function pointsToPathD(pts: Pt[]): string {
  if (pts.length === 0) return "";
  return pts
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
}

/**
 * Build the hand-drawn road SVG passing through the measured station centers,
 * with organic pen-waver curbs, dashed lane line, roadside milestones,
 * directional chevrons, and start/finish markings.
 */
function buildRoad(
  track: HTMLElement,
  roadSvg: SVGSVGElement,
  roadLayer: SVGGElement,
  stations: HTMLElement[],
): RoadGeometry | null {
  const trackRect = track.getBoundingClientRect();
  if (trackRect.width <= 0 || trackRect.height <= 0 || stations.length === 0) return null;

  const isDesktop = window.innerWidth >= 1024;
  const stationPts: Pt[] = stations.map((st) => {
    const r = st.getBoundingClientRect();
    return {
      x: r.left + r.width / 2 - trackRect.left,
      y: r.top + r.height / 2 - trackRect.top,
    };
  });

  const midX = isDesktop ? trackRect.width / 2 : stationPts[0]!.x;
  const startPt: Pt = { x: midX, y: 14 };
  const endPt: Pt = { x: midX, y: Math.max(trackRect.height - 18, stationPts[stationPts.length - 1]!.y + 44) };
  const waypoints = [startPt, ...stationPts, endPt];

  roadSvg.setAttribute("viewBox", `0 0 ${trackRect.width.toFixed(0)} ${trackRect.height.toFixed(0)}`);
  roadLayer.replaceChildren();

  const centerPath = svgEl("path", {
    d: smoothRoadD(waypoints),
    fill: "none",
    stroke: "none",
  });
  roadLayer.appendChild(centerPath);

  const totalLen = centerPath.getTotalLength();
  if (!Number.isFinite(totalLen) || totalLen <= 1) return null;

  const halfW = isDesktop ? 23 : window.innerWidth >= 768 ? 14 : 11;
  const samples = 110;
  const leftPts: Pt[] = [];
  const rightPts: Pt[] = [];
  const lanePts: Pt[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const dist = t * totalLen;
    const p = centerPath.getPointAtLength(dist);
    const p2 = centerPath.getPointAtLength(Math.min(totalLen, dist + 2));
    const p1 = centerPath.getPointAtLength(Math.max(0, dist - 2));
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const mag = Math.hypot(dx, dy) || 1;
    const nx = -dy / mag;
    const ny = dx / mag;

    const wobL = Math.sin(t * 33) * 1.5 + Math.cos(t * 61) * 0.7;
    const wobR = Math.cos(t * 29) * 1.5 + Math.sin(t * 53) * 0.7;
    const wobC = Math.sin(t * 23) * 0.9;

    leftPts.push({ x: p.x + nx * (halfW + wobL), y: p.y + ny * (halfW + wobL) });
    rightPts.push({ x: p.x - nx * (halfW + wobR), y: p.y - ny * (halfW + wobR) });
    lanePts.push({ x: p.x + nx * wobC, y: p.y + ny * wobC });
  }

  const leftD = pointsToPathD(leftPts);
  const rightD = pointsToPathD(rightPts);
  const laneD = pointsToPathD(lanePts);

  // Faint proposed/ghost road edges visible ahead of the cube
  roadLayer.appendChild(svgEl("path", { class: "workflow__road-curb--ghost", d: leftD }));
  roadLayer.appendChild(svgEl("path", { class: "workflow__road-curb--ghost", d: rightD }));

  // Hand-drawn center lane dashes
  roadLayer.appendChild(svgEl("path", { class: "workflow__road-lane", d: laneD }));

  // Solid ink road edges drawn progressively as the cube travels
  const inkLeft = svgEl("path", { class: "workflow__road-curb--ink", d: leftD });
  const inkRight = svgEl("path", { class: "workflow__road-curb--ink", d: rightD });
  roadLayer.appendChild(inkLeft);
  roadLayer.appendChild(inkRight);

  const inkCurbs = [inkLeft, inkRight].map((path) => {
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len}`;
    return { path, len };
  });

  // Trailhead ("IDEA") start bars + small directional arrow
  const startG = svgEl("g", { class: "workflow__road-decor" });
  startG.appendChild(
    svgEl("path", {
      d: `M ${(startPt.x - halfW - 6).toFixed(1)} ${(startPt.y - 2).toFixed(1)} Q ${startPt.x.toFixed(1)} ${(startPt.y + 1).toFixed(1)} ${(startPt.x + halfW + 6).toFixed(1)} ${(startPt.y - 1).toFixed(1)}`,
    }),
  );
  startG.appendChild(
    svgEl("path", {
      d: `M ${(startPt.x - halfW - 4).toFixed(1)} ${(startPt.y + 5).toFixed(1)} Q ${startPt.x.toFixed(1)} ${(startPt.y + 7).toFixed(1)} ${(startPt.x + halfW + 4).toFixed(1)} ${(startPt.y + 5).toFixed(1)}`,
    }),
  );
  if (isDesktop) {
    const startTag = svgEl("text", {
      class: "workflow__road-sign-text",
      x: (startPt.x + halfW + 14).toFixed(1),
      y: (startPt.y + 4).toFixed(1),
    });
    startTag.textContent = "IDEA";
    roadLayer.appendChild(startTag);
  }
  roadLayer.appendChild(startG);

  // Directional chevrons + roadside organic tufts along the bends
  const decorFracs = [0.15, 0.34, 0.51, 0.69, 0.86];
  for (let idx = 0; idx < decorFracs.length; idx++) {
    const f = decorFracs[idx]!;
    const dist = f * totalLen;
    const p = centerPath.getPointAtLength(dist);
    const pNext = centerPath.getPointAtLength(Math.min(totalLen, dist + 3));
    const dx = pNext.x - p.x;
    const dy = pNext.y - p.y;
    const mag = Math.hypot(dx, dy) || 1;
    const ux = dx / mag;
    const uy = dy / mag;
    const nx = -uy;
    const ny = ux;

    // Road chevron inside the lane on alternating segments
    if (idx % 2 === 0) {
      const tipX = p.x + ux * 5;
      const tipY = p.y + uy * 5;
      const wing1X = p.x - ux * 4 + nx * 6;
      const wing1Y = p.y - uy * 4 + ny * 6;
      const wing2X = p.x - ux * 4 - nx * 6;
      const wing2Y = p.y - uy * 4 - ny * 6;
      roadLayer.appendChild(
        svgEl("path", {
          class: "workflow__road-decor",
          d: `M ${wing1X.toFixed(1)} ${wing1Y.toFixed(1)} L ${tipX.toFixed(1)} ${tipY.toFixed(1)} L ${wing2X.toFixed(1)} ${wing2Y.toFixed(1)}`,
        }),
      );
    }

    // Small sketchy roadside tuft / pebble outside the shoulder
    const side = idx % 2 === 0 ? 1 : -1;
    const bx = p.x + nx * side * (halfW + 11);
    const by = p.y + ny * side * (halfW + 11);
    roadLayer.appendChild(
      svgEl("path", {
        class: "workflow__road-decor",
        d: `M ${(bx - 3).toFixed(1)} ${(by + 2).toFixed(1)} Q ${bx.toFixed(1)} ${(by - 4).toFixed(1)} ${(bx + 3).toFixed(1)} ${(by + 2).toFixed(1)}`,
      }),
    );
    roadLayer.appendChild(
      svgEl("circle", {
        class: "workflow__road-decor-fill",
        cx: (bx + side * 6).toFixed(1),
        cy: (by + 4).toFixed(1),
        r: "1.4",
      }),
    );
  }

  // Find each station's fraction along the centerline & draw milestone + signpost
  const stationFractions: number[] = [];
  const milestones: SVGGElement[] = [];

  stations.forEach((st, idx) => {
    const sp = stationPts[idx]!;
    let bestDist = 0;
    let bestErr = Infinity;
    for (let k = 0; k <= 160; k++) {
      const d = (k / 160) * totalLen;
      const q = centerPath.getPointAtLength(d);
      const err = Math.hypot(q.x - sp.x, q.y - sp.y);
      if (err < bestErr) {
        bestErr = err;
        bestDist = d;
      }
    }
    stationFractions.push(bestDist / totalLen);

    const onRoad = centerPath.getPointAtLength(bestDist);
    const mg = svgEl("g", {
      class: "workflow__road-milestone",
      "data-road-milestone": String(idx),
    });

    // Junction ring on the road
    mg.appendChild(
      svgEl("circle", {
        class: "workflow__road-milestone-ring",
        cx: onRoad.x.toFixed(1),
        cy: onRoad.y.toFixed(1),
        r: isDesktop ? "11" : "8",
      }),
    );
    mg.appendChild(
      svgEl("circle", {
        class: "workflow__road-milestone-dot",
        cx: onRoad.x.toFixed(1),
        cy: onRoad.y.toFixed(1),
        r: isDesktop ? "4.2" : "3.2",
      }),
    );

    // Small hand-drawn roadside milepost sign on desktop
    if (isDesktop) {
      const dir = idx === 1 ? 1 : -1;
      const postX = onRoad.x + dir * (halfW + 16);
      const postY = onRoad.y;
      mg.appendChild(
        svgEl("path", {
          class: "workflow__road-decor--ink",
          d: `M ${postX.toFixed(1)} ${(postY + 12).toFixed(1)} L ${postX.toFixed(1)} ${(postY - 12).toFixed(1)}`,
        }),
      );
      const signW = 24;
      const signX = dir > 0 ? postX : postX - signW;
      mg.appendChild(
        svgEl("path", {
          class: "workflow__road-sign",
          d: `M ${signX.toFixed(1)} ${(postY - 14).toFixed(1)} L ${(signX + signW).toFixed(1)} ${(postY - 14).toFixed(1)} L ${(signX + signW).toFixed(1)} ${(postY + 2).toFixed(1)} L ${signX.toFixed(1)} ${(postY + 2).toFixed(1)} Z`,
        }),
      );
      const label = svgEl("text", {
        class: "workflow__road-sign-text",
        x: (signX + signW / 2).toFixed(1),
        y: (postY - 3).toFixed(1),
        "text-anchor": "middle",
      });
      label.textContent = st.dataset.stepNum ?? `0${idx + 1}`;
      mg.appendChild(label);
    }

    roadLayer.appendChild(mg);
    milestones.push(mg);
  });

  // Destination finish bar + flag at endPt
  const finishG = svgEl("g", { class: "workflow__road-decor--ink" });
  finishG.appendChild(
    svgEl("path", {
      d: `M ${(endPt.x - halfW - 6).toFixed(1)} ${endPt.y.toFixed(1)} Q ${endPt.x.toFixed(1)} ${(endPt.y + 2).toFixed(1)} ${(endPt.x + halfW + 6).toFixed(1)} ${endPt.y.toFixed(1)}`,
    }),
  );
  // Small hand-drawn finish flag
  const flagX = endPt.x + halfW + 10;
  const flagY = endPt.y;
  finishG.appendChild(
    svgEl("path", {
      d: `M ${flagX.toFixed(1)} ${(flagY + 4).toFixed(1)} L ${flagX.toFixed(1)} ${(flagY - 18).toFixed(1)} Q ${(flagX + 10).toFixed(1)} ${(flagY - 21).toFixed(1)} ${(flagX + 18).toFixed(1)} ${(flagY - 16).toFixed(1)} Q ${(flagX + 9).toFixed(1)} ${(flagY - 11).toFixed(1)} ${flagX.toFixed(1)} ${(flagY - 10).toFixed(1)}`,
    }),
  );
  if (isDesktop) {
    const endTag = svgEl("text", {
      class: "workflow__road-sign-text",
      x: (endPt.x - halfW - 14).toFixed(1),
      y: (endPt.y + 4).toFixed(1),
      "text-anchor": "end",
    });
    endTag.textContent = "DECISION";
    roadLayer.appendChild(endTag);
  }
  roadLayer.appendChild(finishG);

  return { centerPath, totalLen, inkCurbs, milestones, stationFractions };
}

/**
 * Workflow road + gliding cube. Measures the real step coordinates, draws the
 * hand-drawn winding road, and drives the cube along centerPath.getPointAtLength()
 * while revealing each step's copy and backgroundless hand-drawn SVG.
 */
function setupTimeline() {
  const section = document.querySelector<HTMLElement>(".workflow");
  const track = section?.querySelector<HTMLElement>("[data-workflow-track]");
  const roadSvg = track?.querySelector<SVGSVGElement>("[data-workflow-road]");
  const roadLayer = track?.querySelector<SVGGElement>("[data-road-layer]");
  if (!section || !track || !roadSvg || !roadLayer) return;

  const steps = Array.from(section.querySelectorAll<HTMLElement>(".workflow__step"));
  const stations = steps
    .map((step) => step.querySelector<HTMLElement>("[data-tl-station]"))
    .filter((el): el is HTMLElement => el !== null);
  if (steps.length === 0 || stations.length !== steps.length) return;

  const hasMotion = document.documentElement.classList.contains("has-motion");
  let road: RoadGeometry | null = buildRoad(track, roadSvg, roadLayer, stations);
  const lead = 0.085;
  let queued = false;

  const update = () => {
    queued = false;
    const rect = track.getBoundingClientRect();
    if (rect.height <= 0) return;
    if (!road) road = buildRoad(track, roadSvg, roadLayer, stations);

    const vh = window.innerHeight || 1;
    const anchor = vh * 0.58;
    const progress = hasMotion ? clamp01((anchor - rect.top) / rect.height) : 1;
    track.style.setProperty("--tl-progress", progress.toFixed(4));

    if (road) {
      track.classList.add("has-road");
      const dist = progress * road.totalLen;
      const pt = road.centerPath.getPointAtLength(dist);
      const ptAhead = road.centerPath.getPointAtLength(Math.min(road.totalLen, dist + 4));
      const rawDeg = Math.atan2(ptAhead.y - pt.y, ptAhead.x - pt.x) * (180 / Math.PI) - 90;
      const clampedDeg = Math.max(-16, Math.min(16, rawDeg * 0.45));
      track.style.setProperty("--cube-x", `${pt.x.toFixed(1)}px`);
      track.style.setProperty("--cube-y", `${pt.y.toFixed(1)}px`);
      track.style.setProperty("--cube-rot", `${clampedDeg.toFixed(2)}deg`);

      const trailDist = Math.max(0, dist - 22);
      const tp = road.centerPath.getPointAtLength(trailDist);
      const tpAhead = road.centerPath.getPointAtLength(Math.min(road.totalLen, trailDist + 4));
      const trailDeg = Math.atan2(tpAhead.y - tp.y, tpAhead.x - tp.x) * (180 / Math.PI) - 90;
      const clampedTrail = Math.max(-16, Math.min(16, trailDeg * 0.45));
      track.style.setProperty("--trail-x", `${tp.x.toFixed(1)}px`);
      track.style.setProperty("--trail-y", `${tp.y.toFixed(1)}px`);
      track.style.setProperty("--trail-rot", `${clampedTrail.toFixed(2)}deg`);

      for (const curb of road.inkCurbs) {
        curb.path.style.strokeDashoffset = `${(curb.len * (1 - progress)).toFixed(1)}`;
      }
    }

    let current = -1;
    steps.forEach((step, index) => {
      const s = road?.stationFractions[index] ?? (index + 0.5) / steps.length;
      const start = Math.max(0, s - lead);
      const end = Math.min(1, s + lead);
      const local =
        end > start ? clamp01((progress - start) / (end - start)) : progress >= s ? 1 : 0;
      step.style.setProperty("--tp", local.toFixed(4));

      const reached = progress >= s - 0.015;
      step.classList.toggle("is-reached", reached);
      road?.milestones[index]?.classList.toggle("is-reached", reached);
      if (reached) current = index;
    });

    steps.forEach((step, index) => {
      step.classList.toggle("is-current", index === current);
      step.classList.toggle("is-past", index < current);
    });
  };

  const rebuild = () => {
    road = buildRoad(track, roadSvg, roadLayer, stations);
    update();
  };

  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(rebuild);
    ro.observe(track);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", rebuild);
  window.addEventListener("load", rebuild, { once: true });
  update();
}

/**
 * Footer underlay and blur-stagger reveal: sticky underlay activates whenever
 * the footer fits the viewport, and --p tracks how much of the footer has been
 * uncovered beneath main so visuals and text blur-stagger-fade in smoothly.
 */
function setupFooterReveal() {
  const footer = document.querySelector<HTMLElement>("[data-footer]");
  const main = document.querySelector("main");
  if (!footer) return;

  const hasMotion = document.documentElement.classList.contains("has-motion");
  let queued = false;

  const fit = () => {
    document.body.classList.toggle(
      "site--footer-reveal",
      footer.offsetHeight <= window.innerHeight,
    );
  };

  const draw = () => {
    queued = false;
    if (!main || !hasMotion) {
      footer.style.setProperty("--p", "1");
      footer.classList.add("is-lit");
      return;
    }
    const revealed = window.innerHeight - main.getBoundingClientRect().bottom;
    const span = Math.max(Math.min(footer.offsetHeight, window.innerHeight * 0.92), 1);
    const p = clamp01(revealed / span);
    footer.style.setProperty("--p", p.toFixed(4));
    footer.classList.toggle("is-lit", p >= 0.92);
  };

  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(draw);
  };

  const onResize = () => {
    fit();
    queue();
  };

  fit();
  draw();
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", onResize);
  window.addEventListener("load", onResize, { once: true });
}

/**
 * Footer email field: the site has no mailing backend, so Submit hands the
 * address to the visitor's mail app addressed to the studio inbox.
 */
function setupFooter() {
  const form = document.querySelector<HTMLFormElement>("[data-footer-form]");
  if (!form) return;
  const input = form.querySelector<HTMLInputElement>("input[type=email]");
  const note = form.querySelector<HTMLElement>("[data-footer-note]");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!input) return;
    if (!input.checkValidity()) {
      input.reportValidity();
      return;
    }
    const email = input.value.trim();
    if (note) note.textContent = "Opening your mail app to finish";
    window.location.href = `mailto:hello@sketchroom.app?subject=${encodeURIComponent(
      "Sketchroom updates",
    )}&body=${encodeURIComponent(`Please add ${email} to Sketchroom updates.`)}`;
  });
}

function splitIntoLetters(el: HTMLElement, startIndex: number, totalCount: number): number {
  const text = el.textContent ?? "";
  let index = startIndex;
  const tokens = text.split(/(\s+)/);
  const html = tokens
    .map((token) => {
      if (token.length === 0) return "";
      if (/^\s+$/.test(token)) return token.includes("\n") ? "<br/>" : " ";
      const chars = Array.from(token)
        .map((c) => {
          const span = `<span class="lr-char" style="--i:${index};--n:${totalCount}">${escapeHtml(c)}</span>`;
          index += 1;
          return span;
        })
        .join("");
      return `<span class="lr-word">${chars}</span>`;
    })
    .join("");
  el.innerHTML = html;
  el.setAttribute("aria-hidden", "true");
  el.dataset.letterReady = "true";
  return index;
}

/**
 * Split text of [data-letter-reveal] elements into word-wrapped per-character
 * spans. Elements inside a [data-letter-group] share one continuous sequence
 * so multi-line sentences render letter-by-letter from first char to last.
 */
function setupLetterReveal() {
  const groups = Array.from(document.querySelectorAll<HTMLElement>("[data-letter-group]"));
  for (const group of groups) {
    const lines = Array.from(group.querySelectorAll<HTMLElement>("[data-letter-reveal]"));
    if (lines.length === 0) continue;
    const fullText = lines
      .map((line) => (line.textContent ?? "").trim())
      .filter(Boolean)
      .join(" ");
    if (!group.getAttribute("aria-label") && fullText) {
      group.setAttribute("aria-label", fullText);
    }
    const total = lines.reduce(
      (sum, line) => sum + Array.from(line.textContent ?? "").filter((c) => c.trim().length > 0).length,
      0,
    );
    let offset = 0;
    for (const line of lines) {
      if (line.dataset.letterReady === "true") continue;
      offset = splitIntoLetters(line, offset, total);
    }
  }

  const standalone = Array.from(
    document.querySelectorAll<HTMLElement>("[data-letter-reveal]"),
  ).filter((el) => el.dataset.letterReady !== "true");
  for (const el of standalone) {
    const text = (el.textContent ?? "").trim();
    if (!el.getAttribute("aria-label") && text) {
      el.setAttribute("aria-label", text);
    }
    const total = Array.from(el.textContent ?? "").filter((c) => c.trim().length > 0).length;
    splitIntoLetters(el, 0, total);
  }
}

export function init() {
  setupLetterReveal();
  setupNav();
  setupTimeline();
  setupFooterReveal();
  setupFooter();
  document
    .querySelectorAll<HTMLElement>("[data-live-demo]")
    .forEach((root) => setupLiveDemo(root));

  if (document.documentElement.classList.contains("has-motion")) {
    setupCubes();
    setupScrub();
  }
}
