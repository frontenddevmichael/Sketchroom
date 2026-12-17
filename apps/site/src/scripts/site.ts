/**
 * Landing interactions. The live canvas card frames the product's real canvas
 * (apps/app/embed.html) and mirrors the proposal status it reports back.
 * Motion is scroll-linked: every section and timeline station gets its own
 * progress value, and the cube runs on Three.js (scripts/cube.ts).
 */
import { mountCube } from "./cube";

type DemoStatus = "open" | "accepted" | "dismissed";
type DemoAction = "accept" | "dismiss" | "reset";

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
    // Only a real move of focus elsewhere closes; a click on the mark hides
    // the island, which drops focus to the body (relatedTarget is null).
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
 * Scroll-linked scrub. Each [data-scrub] section gets --sp (0 when its top is
 * at 92% of the viewport, 1 when it reaches 38%) and --out (0 to 1 as it
 * leaves the top). Each [data-scrub-item] gets its own --sp the same way, so
 * cards and FAQ rows move on their own scroll position. Section CSS turns
 * those numbers into text, card and visual motion.
 */
function setupScrub() {
  const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-scrub]"));
  const items = Array.from(document.querySelectorAll<HTMLElement>("[data-scrub-item]"));
  if (sections.length === 0 && items.length === 0) return;

  let queued = false;
  const update = () => {
    queued = false;
    const vh = window.innerHeight || 1;

    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      // Defaults: 0 when the section top is at 92% of the viewport, 1 at 38%.
      // A section can set data-scrub-start / data-scrub-end (fractions of vh).
      const start = parseFloat(section.dataset.scrubStart ?? "0.92");
      const end = parseFloat(section.dataset.scrubEnd ?? "0.38");
      const span = Math.max(start - end, 0.01);
      const sp = clamp01((vh * start - rect.top) / (vh * span));
      section.style.setProperty("--sp", sp.toFixed(4));
      const out = clamp01(-rect.top / Math.max(rect.height * 0.85, 1));
      section.style.setProperty("--out", out.toFixed(4));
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

/**
 * Timeline train. The train sits at --tl-progress along the track, where
 * 0 is the track top touching 60% of the viewport and 1 is the track bottom
 * touching the same line. Each station gets a local --tp (0..1) over the
 * stretch around the moment the train reaches its ring; the step's elements
 * use that single number with their own ranges and their own motion (copy
 * rises, art draws, blocks pop in, the proposed queue commits). The station
 * the train has reached is marked .is-current; earlier ones are .is-past.
 */
function setupTimeline() {
  const section = document.querySelector<HTMLElement>(".workflow");
  const track = section?.querySelector<HTMLElement>(".workflow__track");
  if (!section || !track) return;
  const steps = Array.from(section.querySelectorAll<HTMLElement>(".workflow__step"));
  if (steps.length === 0) return;
  const rings = steps.map((step) => step.querySelector<HTMLElement>(".workflow__station-ring"));
  const lead = 0.075;

  let queued = false;
  const update = () => {
    queued = false;
    const rect = track.getBoundingClientRect();
    if (rect.height <= 0) return;
    const vh = window.innerHeight || 1;
    const anchor = vh * 0.6;
    const progress = clamp01((anchor - rect.top) / rect.height);
    track.style.setProperty("--tl-progress", progress.toFixed(4));
    const travelY = rect.top + progress * rect.height;

    let current = -1;
    steps.forEach((step, index) => {
      const ring = rings[index];
      const ringRect = ring?.getBoundingClientRect();
      if (!ringRect) return;
      const stationY = ringRect.top + ringRect.height / 2;
      const s = clamp01((stationY - rect.top) / rect.height);
      const start = Math.max(0, s - lead);
      const end = Math.min(1, s + lead);
      const local = end > start ? clamp01((progress - start) / (end - start)) : progress >= s ? 1 : 0;
      step.style.setProperty("--tp", local.toFixed(4));

      const reached = travelY >= stationY - 1;
      step.classList.toggle("is-reached", reached);
      if (reached) current = index;
    });

    steps.forEach((step, index) => {
      step.classList.toggle("is-current", index === current);
      step.classList.toggle("is-past", index < current);
    });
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

/**
 * Footer underlay only when the whole footer fits the viewport. A sticky
 * footer taller than the viewport would hide its own top edge, so shorter
 * windows fall back to the footer sitting in normal flow.
 */
function setupFooterReveal() {
  const footer = document.querySelector<HTMLElement>(".site-footer");
  if (!footer) return;
  const fit = () => {
    document.body.classList.toggle(
      "site--footer-reveal",
      footer.offsetHeight <= window.innerHeight,
    );
  };
  fit();
  window.addEventListener("resize", fit);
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

/**
 * Split text of [data-letter-reveal] elements into per-character spans so the
 * statement and closing titles can blur in letter by letter on scroll.
 */
function setupLetterReveal() {
  const targets = Array.from(
    document.querySelectorAll<HTMLElement>("[data-letter-reveal]"),
  );
  for (const el of targets) {
    if (el.dataset.letterReady === "true") continue;
    const text = el.textContent ?? "";
    const chars = Array.from(text);
    const count = chars.filter((c) => c.trim().length > 0).length;
    let index = 0;
    el.innerHTML = chars
      .map((c) => {
        if (c.trim().length === 0) return c === "\n" ? "<br/>" : " ";
        const span = `<span class="lr-char" style="--i:${index};--n:${count}">${c}</span>`;
        index += 1;
        return span;
      })
      .join("");
    el.dataset.letterReady = "true";
  }
}

export function init() {
  setupLetterReveal();
  setupNav();
  setupFooterReveal();
  setupFooter();
  document
    .querySelectorAll<HTMLElement>("[data-live-demo]")
    .forEach((root) => setupLiveDemo(root));

  if (document.documentElement.classList.contains("has-motion")) {
    setupCubes();
    setupScrub();
    setupTimeline();
  }
}
