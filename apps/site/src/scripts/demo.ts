type Proposal = { name: string; type: string; wire: string };

const PROPOSALS: Record<string, Proposal> = {
  queue: { name: "Compile queue", type: "queue", wire: "M300 74V168" },
  auth: { name: "Auth service", type: "service", wire: "M300 74V168" },
};

/** A local sandbox: nothing is sent anywhere, the only action is commit. */
export function initDemo(root: HTMLElement | null): () => void {
  if (!root) return () => {};

  const proposal = root.querySelector<HTMLElement>("[data-demo-proposal]");
  const name = root.querySelector<HTMLElement>("[data-demo-name]");
  const type = root.querySelector<HTMLElement>("[data-demo-type]");
  const wire = root.querySelector<SVGPathElement>("[data-demo-wire]");
  const status = root.querySelector<HTMLElement>("[data-demo-status]");
  const accept = root.querySelector<HTMLButtonElement>("[data-demo-accept]");
  const reset = root.querySelector<HTMLButtonElement>("[data-demo-reset]");
  const chips = [...root.querySelectorAll<HTMLButtonElement>("[data-demo-chip]")];

  let current: keyof typeof PROPOSALS | null = null;

  const say = (text: string) => {
    if (status) status.textContent = text;
  };

  const propose = (key: keyof typeof PROPOSALS) => {
    const next = PROPOSALS[key];
    if (!next || !proposal) return;
    current = key;
    proposal.hidden = false;
    proposal.classList.remove("is-committed");
    if (name) name.textContent = next.name;
    if (type) type.textContent = `${next.type} · proposed`;
    if (wire) {
      wire.classList.remove("wire-off");
      wire.setAttribute("d", next.wire);
    }
    if (accept) accept.hidden = false;
    if (reset) reset.hidden = false;
    say("Dashed: nothing is committed until you say so.");
  };

  const commit = () => {
    if (!proposal || !current) return;
    proposal.classList.add("is-committed");
    if (type) type.textContent = `${PROPOSALS[current].type} · committed`;
    if (wire) wire.classList.remove("wire--dashed");
    if (accept) accept.hidden = true;
    say("Committed. The spec now lists it.");
  };

  const startOver = () => {
    current = null;
    if (proposal) {
      proposal.hidden = true;
      proposal.classList.remove("is-committed");
    }
    if (wire) {
      wire.classList.add("wire-off", "wire--dashed");
    }
    if (accept) accept.hidden = true;
    if (reset) reset.hidden = true;
    say("Choose a change to propose.");
  };

  const handlers: Array<[HTMLElement, string, EventListener]> = [];
  const bind = (element: HTMLElement | null, type: string, handler: EventListener) => {
    if (!element) return;
    element.addEventListener(type, handler);
    handlers.push([element, type, handler]);
  };

  chips.forEach((chip) =>
    bind(chip, "click", () => {
      const key = chip.dataset.demoChip as keyof typeof PROPOSALS | undefined;
      if (key) propose(key);
    }),
  );
  bind(accept, "click", commit);
  bind(reset, "click", startOver);

  return () => {
    for (const [element, type, handler] of handlers) element.removeEventListener(type, handler);
  };
}
