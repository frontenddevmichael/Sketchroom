import { accept, initialDemo, propose, reject, type DemoState } from "./commit-machine";

const MESSAGES = {
  none: "Proposed. The dashed block is not part of the spec until you accept it.",
  accept: "Committed. Fraud check is solid and now part of the spec.",
  reject: "Dismissed. Nothing was committed and the canvas is unchanged.",
  propose: "Proposed again. Review the dashed block, then accept or reject it.",
} as const;

export function initDemo() {
  const root = document.querySelector<HTMLElement>("[data-demo]");
  if (!root) return;

  const status = root.querySelector<HTMLElement>("[data-demo-status]");
  const label = root.querySelector<HTMLElement>("[data-demo-label]");
  const acceptButton = root.querySelector<HTMLButtonElement>("[data-demo-accept]");
  const rejectButton = root.querySelector<HTMLButtonElement>("[data-demo-reject]");
  const proposeButton = root.querySelector<HTMLButtonElement>("[data-demo-propose]");
  let state: DemoState = { ...initialDemo };

  const render = () => {
    root.dataset.demoState = state.status;
    if (status) status.textContent = MESSAGES[state.lastAction];
    if (label) {
      label.textContent =
        state.status === "committed"
          ? "Committed"
          : state.status === "dismissed"
            ? "Proposal rejected"
            : "AI proposal";
    }
  };

  acceptButton?.addEventListener("click", () => {
    state = accept(state);
    render();
    proposeButton?.focus();
  });

  rejectButton?.addEventListener("click", () => {
    state = reject(state);
    render();
    proposeButton?.focus();
  });

  proposeButton?.addEventListener("click", () => {
    state = propose(state);
    render();
    acceptButton?.focus();
  });

  render();
}
