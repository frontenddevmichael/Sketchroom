export function initTryIt(): () => void {
  const container = document.querySelector<HTMLElement>("[data-try-sandbox]");
  if (!container) return () => {};

  const svg = container.querySelector<SVGSVGElement>("[data-try-svg]");
  const chipQueue = container.querySelector<HTMLButtonElement>("[data-chip-queue]");
  const chipAuth = container.querySelector<HTMLButtonElement>("[data-chip-auth]");
  const chipSplit = container.querySelector<HTMLButtonElement>("[data-chip-split]");
  const acceptBtn = container.querySelector<HTMLButtonElement>("[data-try-accept]");
  const resetBtn = container.querySelector<HTMLButtonElement>("[data-try-reset]");
  const statusNote = container.querySelector<HTMLElement>("[data-try-status]");

  if (!svg) return () => {};

  type TryNode = {
    id: string;
    label: string;
    type: string;
    x: number;
    y: number;
    w: number;
    h: number;
    status: "committed" | "proposed";
  };

  type TryLink = {
    from: string;
    to: string;
    label: string;
    status: "committed" | "proposed";
  };

  let nodes: TryNode[] = [
    { id: "api", label: "Core API", type: "api", x: 140, y: 120, w: 120, h: 56, status: "committed" },
    { id: "db", label: "Main DB", type: "database", x: 440, y: 120, w: 120, h: 56, status: "committed" },
  ];

  let links: TryLink[] = [
    { from: "api", to: "db", label: "reads", status: "committed" },
  ];

  let draggingNodeId: string | null = null;
  let dragOffset = { x: 0, y: 0 };

  function renderSandbox(): void {
    if (!svg) return;
    svg.innerHTML = "";

    // Draw links
    links.forEach((link) => {
      const fromNode = nodes.find((n) => n.id === link.from);
      const toNode = nodes.find((n) => n.id === link.to);
      if (!fromNode || !toNode) return;

      const x1 = fromNode.x + fromNode.w / 2;
      const y1 = fromNode.y + fromNode.h / 2;
      const x2 = toNode.x + toNode.w / 2;
      const y2 = toNode.y + toNode.h / 2;
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;

      const isDashed = link.status === "proposed";

      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.innerHTML = `
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--ink)" stroke-width="1.25" ${isDashed ? 'stroke-dasharray="3 4"' : ""} vector-effect="non-scaling-stroke" />
        <circle cx="${x1}" cy="${y1}" r="3" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.25" />
        <circle cx="${x2}" cy="${y2}" r="3" fill="var(--surface)" stroke="var(--ink)" stroke-width="1.25" />
        <rect x="${midX - 22}" y="${midY - 9}" width="44" height="18" rx="9" fill="var(--surface)" stroke="var(--hair)" stroke-width="1" />
        <text x="${midX}" y="${midY}" text-anchor="middle" dominant-baseline="central" fill="var(--ink-2)" font-family="var(--font-mono)" font-size="9" letter-spacing="0.08em">${link.label}</text>
      `;
      svg.appendChild(g);
    });

    // Draw nodes
    nodes.forEach((node) => {
      const isDashed = node.status === "proposed";
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("transform", `translate(${node.x}, ${node.y})`);
      g.style.cursor = "grab";
      g.innerHTML = `
        <rect width="${node.w}" height="${node.h}" rx="8" fill="var(--surface)" stroke="var(--ink)" stroke-width="${isDashed ? 1 : 1.25}" ${isDashed ? 'stroke-dasharray="3 4"' : ""} />
        <text x="14" y="24" fill="var(--ink)" font-family="var(--font-sans)" font-size="12" font-weight="500">${node.label}</text>
        <text x="14" y="42" fill="var(--ink-2)" font-family="var(--font-mono)" font-size="9" letter-spacing="0.08em" text-transform="uppercase">${node.type} · ${node.status}</text>
      `;

      g.addEventListener("mousedown", (e) => {
        draggingNodeId = node.id;
        const rect = svg.getBoundingClientRect();
        dragOffset = {
          x: e.clientX - rect.left - node.x,
          y: e.clientY - rect.top - node.y,
        };
        g.style.cursor = "grabbing";
      });

      svg.appendChild(g);
    });
  }

  const onMouseMove = (e: MouseEvent) => {
    if (!draggingNodeId || !svg) return;
    const rect = svg.getBoundingClientRect();
    const targetNode = nodes.find((n) => n.id === draggingNodeId);
    if (!targetNode) return;

    targetNode.x = Math.max(10, Math.min(rect.width - targetNode.w - 10, e.clientX - rect.left - dragOffset.x));
    targetNode.y = Math.max(10, Math.min(rect.height - targetNode.h - 10, e.clientY - rect.top - dragOffset.y));
    renderSandbox();
  };

  const onMouseUp = () => {
    draggingNodeId = null;
  };

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);

  function propose(kind: "queue" | "auth" | "split") {
    resetState();

    if (kind === "queue") {
      nodes.push({
        id: "queue",
        label: "Events Queue",
        type: "queue",
        x: 290,
        y: 200,
        w: 120,
        h: 56,
        status: "proposed",
      });
      links.push(
        { from: "api", to: "queue", label: "emits", status: "proposed" },
        { from: "queue", to: "db", label: "writes", status: "proposed" }
      );
    } else if (kind === "auth") {
      nodes.push({
        id: "auth",
        label: "Auth Guard",
        type: "service",
        x: 290,
        y: 40,
        w: 120,
        h: 56,
        status: "proposed",
      });
      links.push({ from: "api", to: "auth", label: "verifies", status: "proposed" });
    } else if (kind === "split") {
      nodes.push({
        id: "refunds",
        label: "Refunds",
        type: "service",
        x: 440,
        y: 220,
        w: 120,
        h: 56,
        status: "proposed",
      });
      links.push({ from: "api", to: "refunds", label: "calls", status: "proposed" });
    }

    if (acceptBtn) acceptBtn.hidden = false;
    if (resetBtn) resetBtn.hidden = false;
    if (statusNote) statusNote.textContent = "Collaborator proposed 1 block (dashed). Click Accept to commit.";
    renderSandbox();
  }

  function resetState() {
    nodes = [
      { id: "api", label: "Core API", type: "api", x: 140, y: 120, w: 120, h: 56, status: "committed" },
      { id: "db", label: "Main DB", type: "database", x: 440, y: 120, w: 120, h: 56, status: "committed" },
    ];
    links = [{ from: "api", to: "db", label: "reads", status: "committed" }];
    if (acceptBtn) acceptBtn.hidden = true;
    if (statusNote) statusNote.textContent = "Select a prompt chip below to see a live proposal.";
    renderSandbox();
  }

  function commitProposal() {
    nodes.forEach((n) => {
      n.status = "committed";
    });
    links.forEach((l) => {
      l.status = "committed";
    });
    if (acceptBtn) acceptBtn.hidden = true;
    if (statusNote) statusNote.textContent = "Proposal committed! Line weight settled to solid.";
    renderSandbox();
  }

  chipQueue?.addEventListener("click", () => propose("queue"));
  chipAuth?.addEventListener("click", () => propose("auth"));
  chipSplit?.addEventListener("click", () => propose("split"));
  acceptBtn?.addEventListener("click", commitProposal);
  resetBtn?.addEventListener("click", resetState);

  renderSandbox();

  return () => {
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
  };
}
