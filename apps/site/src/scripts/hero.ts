/**
 * The hero card frames the product's real canvas (apps/app/embed.html) and
 * mirrors the copilot proposal it reports back so the footer note never
 * claims something the canvas did not do. The iframe ignores the pointer
 * until the visitor clicks the shield, so page scrolling is never trapped;
 * leaving the card returns the pointer and releases canvas focus.
 */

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
  if (message.source !== "sketchroom-embed") return false;
  if (message.type === "release") return true;
  return (
    message.type === "status" &&
    (message.status === "open" || message.status === "accepted" || message.status === "dismissed")
  );
}

function makeButton(label: string, action: DemoAction, tone: "ghost" | "ink"): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `hero__btn hero__btn--${tone}`;
  button.dataset.heroAction = action;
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

export function mountHero(): void {
  const root = document.querySelector<HTMLElement>("[data-hero-canvas]");
  if (!root) return;
  const frame = root.querySelector<HTMLIFrameElement>("[data-hero-frame]");
  const shield = root.querySelector<HTMLButtonElement>("[data-hero-activate]");
  const note = root.querySelector<HTMLElement>("[data-hero-note]");
  const actions = root.querySelector<HTMLElement>("[data-hero-actions]");
  if (!frame || !shield || !note || !actions) return;

  let targetOrigin = "";
  try {
    targetOrigin = new URL(frame.src, window.location.href).origin;
  } catch {
    return;
  }

  let status: DemoStatus = "open";

  const render = (next: DemoStatus): void => {
    status = next;
    note.textContent = COPY[status];
    actions.replaceChildren(...actionsFor(status));
  };

  const send = (action: DemoAction): void => {
    frame.contentWindow?.postMessage(
      { source: "sketchroom-site", type: "proposal", action },
      targetOrigin,
    );
  };

  actions.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>(
      "[data-hero-action]",
    );
    if (!button) return;
    const action = button.dataset.heroAction as DemoAction | undefined;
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
    } else {
      delete root.dataset.active;
    }
  });

  const release = (): void => {
    if (!root.dataset.active) return;
    delete root.dataset.active;
    frame.contentWindow?.postMessage(
      { source: "sketchroom-site", type: "release" },
      targetOrigin,
    );
  };

  shield.addEventListener("click", () => {
    root.dataset.active = "true";
    frame.focus();
  });

  // Mouse users get the shield back when the pointer leaves the card. Touch
  // pointers "leave" as soon as the finger lifts, so touch stays active until
  // the visitor taps outside the card.
  root.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "touch") release();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!root.dataset.active) return;
    if (!root.contains(event.target as Node | null)) release();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") release();
  });
}
