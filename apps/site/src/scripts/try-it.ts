/**
 * Landing "Try it" (docs/03 4.1 item 4): a small SVG diagram, no Excalidraw and
 * no network. Drag the blocks, propose a queue, accept it: dashed becomes solid.
 */

const stage = document.querySelector<HTMLElement>("[data-try]");

if (stage) {
  const wire = stage.querySelector<SVGSVGElement>("[data-wire]");
  const nodes = [...stage.querySelectorAll<HTMLElement>("[data-node]")];
  const propose = document.querySelector<HTMLButtonElement>("[data-propose]");
  const accept = document.querySelector<HTMLButtonElement>("[data-accept]");
  const reset = document.querySelector<HTMLButtonElement>("[data-reset]");
  let queue: HTMLElement | null = null;
  let dragging: { node: HTMLElement; offsetX: number; offsetY: number } | null = null;

  const lineFor = (a: HTMLElement, b: HTMLElement) => {
    const stageRect = stage.getBoundingClientRect();
    const ar = a.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    const x1 = ar.right - stageRect.left;
    const y1 = ar.top + ar.height / 2 - stageRect.top;
    const x2 = br.left - stageRect.left;
    const y2 = br.top + br.height / 2 - stageRect.top;
    return { x1, y1, x2, y2 };
  };

  const draw = () => {
    if (!wire) return;
    const committed = nodes[0] && nodes[1] ? lineFor(nodes[0], nodes[1]) : null;
    const proposed = nodes[1] && queue ? lineFor(nodes[1], queue) : null;
    const line = (coords: { x1: number; y1: number; x2: number; y2: number } | null, dashed: boolean) =>
      coords
        ? `<path d="M${coords.x1} ${coords.y1} L${coords.x2} ${coords.y2}" fill="none"
             stroke="var(--ink-2)" stroke-width="1.25"
             ${dashed ? 'stroke-dasharray="3 4"' : ""} />`
        : "";
    wire.setAttribute("viewBox", `0 0 ${stage.clientWidth} ${stage.clientHeight}`);
    wire.innerHTML = line(committed, false) + line(proposed, !queue?.dataset.committed);
  };

  const placeQueue = () => {
    if (queue) return;
    const created = document.createElement("button");
    created.type = "button";
    created.className = "try-node";
    created.dataset.node = "queue";
    created.dataset.status = "proposed";
    created.style.left = "30%";
    created.style.top = "70%";
    created.innerHTML = "Queue <small>proposed</small>";
    created.addEventListener("pointerdown", (event) => startDrag(event, created));
    stage.append(created);
    queue = created;
    nodes.push(created);
    if (propose) propose.hidden = true;
    if (accept) accept.hidden = false;
    draw();
  };

  const acceptProposal = () => {
    if (!queue) return;
    queue.dataset.status = "committed";
    queue.dataset.committed = "true";
    queue.innerHTML = "Queue <small>queue · committed</small>";
    queue.style.borderStyle = "solid";
    if (accept) accept.hidden = true;
    if (reset) reset.hidden = false;
    draw();
  };

  const restart = () => {
    queue?.remove();
    queue = null;
    nodes.length = 0;
    nodes.push(...stage.querySelectorAll<HTMLElement>("[data-node]"));
    for (const node of nodes) {
      if (node.dataset.node === "api") {
        node.style.left = "8%";
        node.style.top = "14%";
      }
      if (node.dataset.node === "db") {
        node.style.left = "58%";
        node.style.top = "58%";
      }
    }
    if (propose) propose.hidden = false;
    if (accept) accept.hidden = true;
    if (reset) reset.hidden = true;
    draw();
  };

  const startDrag = (event: PointerEvent, node: HTMLElement) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const rect = node.getBoundingClientRect();
    dragging = { node, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top };
    node.dataset.dragging = "true";
    node.setPointerCapture(event.pointerId);
  };

  for (const node of nodes) {
    node.addEventListener("pointerdown", (event) => startDrag(event, node));
    node.addEventListener("click", (event) => {
      // Dragging sets a flag; a plain click should not submit anything.
      event.preventDefault();
    });
  }

  stage.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const stageRect = stage.getBoundingClientRect();
    const nodeRect = dragging.node.getBoundingClientRect();
    const x = ((event.clientX - stageRect.left - dragging.offsetX) / stageRect.width) * 100;
    const y = ((event.clientY - stageRect.top - dragging.offsetY) / stageRect.height) * 100;
    const maxX = 100 - (nodeRect.width / stageRect.width) * 100;
    const maxY = 100 - (nodeRect.height / stageRect.height) * 100;
    dragging.node.style.left = `${Math.max(0, Math.min(maxX, x))}%`;
    dragging.node.style.top = `${Math.max(0, Math.min(maxY, y))}%`;
    draw();
  });

  const endDrag = () => {
    if (!dragging) return;
    delete dragging.node.dataset.dragging;
    dragging = null;
  };

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);
  propose?.addEventListener("click", placeQueue);
  accept?.addEventListener("click", acceptProposal);
  reset?.addEventListener("click", restart);
  window.addEventListener("resize", draw, { passive: true });

  draw();
}
