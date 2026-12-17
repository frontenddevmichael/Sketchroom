/**
 * Landing interactions. The only stateful piece is the live canvas card: the
 * iframe is the product's real canvas (apps/app/embed.html). The landing sends
 * proposal actions in and reflects the status the canvas reports back, so the
 * footer buttons never claim something the canvas did not do.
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
  return message.source === "sketchroom-embed" && typeof message.type === "string";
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

export function init() {
  document
    .querySelectorAll<HTMLElement>("[data-live-demo]")
    .forEach((root) => setupLiveDemo(root));
}
