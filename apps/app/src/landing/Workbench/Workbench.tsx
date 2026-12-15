import { Button } from "@sketchroom/ui";
import {
  Braces,
  Check,
  Copy,
  Database,
  Globe,
  ListOrdered,
  Monitor,
  RotateCcw,
  Server,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { BlockType, Relation, SrElement } from "@sketchroom/spec";
import styles from "./Workbench.module.css";

type Status = "committed" | "proposed";

type Block = {
  id: string;
  type: BlockType;
  name: string;
  x: number;
  y: number;
  status: Status;
};

type Wire = {
  id: string;
  from: string;
  to: string;
  rel: Relation;
  status: Status;
};

type Scene = { blocks: Block[]; wires: Wire[] };

const RELATIONS = ["calls", "reads", "writes", "emits", "depends"] as const satisfies readonly Relation[];

const TYPES: { type: BlockType; label: string; icon: typeof Server }[] = [
  { type: "service", label: "Service", icon: Server },
  { type: "api", label: "API", icon: Braces },
  { type: "database", label: "Database", icon: Database },
  { type: "queue", label: "Queue", icon: ListOrdered },
  { type: "screen", label: "Screen", icon: Monitor },
  { type: "external", label: "External", icon: Globe },
];

const ICONS = Object.fromEntries(TYPES.map((item) => [item.type, item.icon])) as Record<
  BlockType,
  typeof Server
>;

const LABELS = Object.fromEntries(TYPES.map((item) => [item.type, item.label])) as Record<
  BlockType,
  string
>;

const NAMES: Record<BlockType, string> = {
  service: "new service",
  api: "new api",
  database: "new database",
  queue: "new queue",
  screen: "new screen",
  external: "new external",
};

/** Two arrangements of the same demo room: wide sheet, and a phone sheet. */
const WIDE: Scene = {
  blocks: [
    { id: "b-checkout", type: "screen", name: "checkout", x: 0, y: 0.16, status: "committed" },
    { id: "b-gateway", type: "api", name: "gateway", x: 0.28, y: 0.16, status: "committed" },
    { id: "b-billing", type: "service", name: "billing", x: 0.56, y: 0.16, status: "committed" },
    { id: "b-ledger", type: "database", name: "ledger", x: 0.84, y: 0.16, status: "committed" },
    { id: "b-job", type: "queue", name: "jobs", x: 0.28, y: 0.64, status: "proposed" },
  ],
  wires: [
    { id: "w-1", from: "b-checkout", to: "b-gateway", rel: "calls", status: "committed" },
    { id: "w-2", from: "b-gateway", to: "b-billing", rel: "calls", status: "committed" },
    { id: "w-3", from: "b-billing", to: "b-ledger", rel: "writes", status: "committed" },
    { id: "w-4", from: "b-job", to: "b-billing", rel: "emits", status: "proposed" },
  ],
};

/** Two rows of two: the room on a tablet or a split window. */
const MID: Scene = {
  blocks: [
    { id: "b-checkout", type: "screen", name: "checkout", x: 0, y: 0.05, status: "committed" },
    { id: "b-gateway", type: "api", name: "gateway", x: 0.55, y: 0.05, status: "committed" },
    { id: "b-billing", type: "service", name: "billing", x: 0, y: 0.66, status: "committed" },
    { id: "b-ledger", type: "database", name: "ledger", x: 0.55, y: 0.66, status: "committed" },
    { id: "b-job", type: "queue", name: "jobs", x: 0.28, y: 0.36, status: "proposed" },
  ],
  wires: [
    { id: "w-1", from: "b-checkout", to: "b-gateway", rel: "calls", status: "committed" },
    { id: "w-2", from: "b-gateway", to: "b-ledger", rel: "reads", status: "committed" },
    { id: "w-3", from: "b-billing", to: "b-ledger", rel: "writes", status: "committed" },
    { id: "w-4", from: "b-job", to: "b-billing", rel: "emits", status: "proposed" },
  ],
};

const NARROW: Scene = {
  blocks: [
    { id: "b-checkout", type: "screen", name: "checkout", x: 0, y: 0, status: "committed" },
    { id: "b-gateway", type: "api", name: "gateway", x: 0.3, y: 0.3, status: "committed" },
    { id: "b-ledger", type: "database", name: "ledger", x: 0.06, y: 0.6, status: "committed" },
    { id: "b-job", type: "queue", name: "jobs", x: 0.34, y: 0.9, status: "proposed" },
  ],
  wires: [
    { id: "w-1", from: "b-checkout", to: "b-gateway", rel: "calls", status: "committed" },
    { id: "w-2", from: "b-gateway", to: "b-ledger", rel: "reads", status: "committed" },
    { id: "w-3", from: "b-job", to: "b-gateway", rel: "emits", status: "proposed" },
  ],
};

const copy = (scene: Scene): Scene => ({
  blocks: scene.blocks.map((block) => ({ ...block })),
  wires: scene.wires.map((wire) => ({ ...wire })),
});

type Mode = "wide" | "mid" | "narrow";

const SCENES: Record<Mode, Scene> = { wide: WIDE, mid: MID, narrow: NARROW };

/** The room rearranges rather than shrinks: four in a row, two by two, or a stack. */
const modeFor = (width: number): Mode => (width >= 900 ? "wide" : width >= 520 ? "mid" : "narrow");

function toElements(scene: Scene): SrElement[] {
  const blocks = scene.blocks.map((block) => ({
    id: block.id,
    customData: {
      sr: {
        v: 1 as const,
        kind: "block" as const,
        type: block.type,
        name: block.name,
        status: block.status,
        ...(block.status === "proposed" ? { proposalId: `p-${block.id}` } : {}),
      },
    },
  }));
  const wires = scene.wires.map((wire) => ({
    id: wire.id,
    startBinding: { elementId: wire.from },
    endBinding: { elementId: wire.to },
    customData: {
      sr: {
        v: 1 as const,
        kind: "connector" as const,
        rel: wire.rel,
        status: wire.status,
        ...(wire.status === "proposed" ? { proposalId: `p-${wire.id}` } : {}),
      },
    },
  }));
  return [...blocks, ...wires];
}

/**
 * The working sheet under the hero.
 *
 * This is not a picture of the product: it is the product's own model. Typed
 * blocks, labelled connectors, dashed proposals and committed ink, and the real
 * `@sketchroom/spec` compiler behind the Brief tab (loaded on demand, so the
 * landing bundle never carries it). Drag a block, drag a port to wire two
 * blocks, rename, commit the dashed queue, and read the brief change.
 */
export function Workbench() {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [scene, setScene] = useState<Scene>(() => copy(WIDE));
  const [seeded, setSeeded] = useState<Mode | null>(null);
  const [selected, setSelected] = useState<{ kind: "block" | "wire"; id: string } | null>(null);
  const [link, setLink] = useState<{ from: string; x: number; y: number } | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [hoverWire, setHoverWire] = useState<string | null>(null);
  const [linkTo, setLinkTo] = useState("");
  const [briefOpen, setBriefOpen] = useState(false);
  const [markdown, setMarkdown] = useState("");
  const [copied, setCopied] = useState(false);
  const specRef = useRef<typeof import("@sketchroom/spec") | null>(null);
  const dragRef = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);

  const w = box.w;
  const h = box.h;
  const cw = Math.min(200, Math.max(132, w * 0.24));
  const ch = Math.min(78, Math.max(56, w * 0.09));
  const gutter = Math.min(28, Math.max(10, w * 0.03));
  const aw = Math.max(1, w - cw - gutter * 2);
  const ah = Math.max(1, h - ch - gutter * 2);

  useLayoutEffect(() => {
    const node = sheetRef.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      setBox((current) =>
        Math.abs(current.w - rect.width) < 1 && Math.abs(current.h - rect.height) < 1
          ? current
          : { w: rect.width, h: rect.height },
      );
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Seed once the sheet has a size, and re-seed when the room changes shape.
  useEffect(() => {
    if (w === 0) return;
    const mode = modeFor(w);
    if (seeded === mode) return;
    setScene(copy(SCENES[mode]));
    setSelected(null);
    setSeeded(mode);
  }, [w, seeded]);

  // Compile on demand: the package never enters the landing chunk until opened.
  useEffect(() => {
    if (!briefOpen) return;
    let alive = true;
    if (specRef.current) return;
    void import("@sketchroom/spec").then((module) => {
      if (!alive) return;
      specRef.current = module;
      setMarkdown(module.toMarkdown(module.compile(toElements(scene)), { roomName: "checkout flow" }));
    });
    return () => {
      alive = false;
    };
  }, [briefOpen, scene]);

  useEffect(() => {
    if (!briefOpen || !specRef.current) return;
    const module = specRef.current;
    setMarkdown(module.toMarkdown(module.compile(toElements(scene)), { roomName: "checkout flow" }));
  }, [briefOpen, scene]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  // Drag: window listeners so the pointer can leave the card.
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = event.clientX - drag.sx;
      const dy = event.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) > 4) drag.moved = true;
      if (!drag.moved) return;
      const nx = Math.min(1, Math.max(0, (drag.ox * aw + dx) / aw));
      const ny = Math.min(1, Math.max(0, (drag.oy * ah + dy) / ah));
      setScene((current) => ({
        ...current,
        blocks: current.blocks.map((block) => (block.id === drag.id ? { ...block, x: nx, y: ny } : block)),
      }));
    };
    const onUp = () => {
      if (!dragRef.current) return;
      const moved = dragRef.current.moved;
      dragRef.current = null;
      justDragged.current = moved;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [aw, ah]);

  const blockById = useCallback(
    (id: string) => scene.blocks.find((block) => block.id === id),
    [scene.blocks],
  );

  const selectBlock = (id: string) => {
    if (justDragged.current) {
      justDragged.current = false;
      return;
    }
    setSelected({ kind: "block", id });
  };

  const startDrag = (event: React.PointerEvent<HTMLButtonElement>, block: Block) => {
    if (event.button !== 0) return;
    dragRef.current = { id: block.id, sx: event.clientX, sy: event.clientY, ox: block.x, oy: block.y, moved: false };
    setSelected({ kind: "block", id: block.id });
  };

  const startLink = (event: React.PointerEvent<HTMLSpanElement>, block: Block) => {
    event.stopPropagation();
    event.preventDefault();
    const rect = sheetRef.current?.getBoundingClientRect();
    if (!rect) return;
    setLink({ from: block.id, x: event.clientX - rect.left, y: event.clientY - rect.top });
  };

  const onSheetMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!link) return;
    const rect = sheetRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    setLink({ ...link, x, y });
    const hit = scene.blocks.find((block) => {
      if (block.id === link.from) return false;
      const left = gutter + block.x * aw;
      const top = gutter + block.y * ah;
      return x >= left && x <= left + cw && y >= top && y <= top + ch;
    });
    setDropTarget(hit?.id ?? null);
  };

  const finishLink = () => {
    if (!link) return;
    const target = dropTarget;
    setLink(null);
    setDropTarget(null);
    if (!target) return;
    setScene((current) => {
      const existing = current.wires.find(
        (wire) =>
          (wire.from === link.from && wire.to === target) ||
          (wire.from === target && wire.to === link.from),
      );
      if (existing) return current;
      const wire: Wire = {
        id: `w-${Date.now().toString(36)}`,
        from: link.from,
        to: target,
        rel: "calls",
        status: "committed",
      };
      setSelected({ kind: "wire", id: wire.id });
      return { ...current, wires: [...current.wires, wire] };
    });
  };

  const connect = (from: string, to: string) => {
    if (!from || !to || from === to) return;
    setScene((current) => {
      if (current.wires.some((wire) => (wire.from === from && wire.to === to) || (wire.from === to && wire.to === from))) {
        return current;
      }
      const wire: Wire = { id: `w-${Date.now().toString(36)}`, from, to, rel: "calls", status: "committed" };
      setSelected({ kind: "wire", id: wire.id });
      return { ...current, wires: [...current.wires, wire] };
    });
    setLinkTo("");
  };

  const addBlock = (type: BlockType) => {
    const id = `b-${Date.now().toString(36)}`;
    setScene((current) => {
      const taken = current.blocks.map((block) => ({ x: block.x, y: block.y }));
      let slot = { x: 0.1, y: 0.5 };
      for (let row = 0; row < 3; row += 1) {
        for (let column = 0; column < 3; column += 1) {
          const candidate = { x: 0.06 + column * 0.3, y: 0.08 + row * 0.3 };
          if (!taken.some((item) => Math.abs(item.x - candidate.x) < 0.16 && Math.abs(item.y - candidate.y) < 0.16)) {
            slot = candidate;
            row = 3;
            break;
          }
        }
      }
      const block: Block = { id, type, name: NAMES[type], x: slot.x, y: slot.y, status: "committed" };
      return { ...current, blocks: [...current.blocks, block] };
    });
    setSelected({ kind: "block", id });
  };

  const commit = (id: string) => {
    setScene((current) => ({
      blocks: current.blocks.map((block) => (block.id === id ? { ...block, status: "committed" } : block)),
      wires: current.wires.map((wire) =>
        wire.from === id || wire.to === id ? { ...wire, status: "committed" } : wire,
      ),
    }));
  };

  const removeBlock = (id: string) => {
    setScene((current) => ({
      blocks: current.blocks.filter((block) => block.id !== id),
      wires: current.wires.filter((wire) => wire.from !== id && wire.to !== id),
    }));
    setSelected(null);
  };

  const removeWire = (id: string) => {
    setScene((current) => ({ ...current, wires: current.wires.filter((wire) => wire.id !== id) }));
    setSelected(null);
  };

  const reset = () => {
    setScene(copy(SCENES[seeded ?? "wide"]));
    setSelected(null);
    setLinkTo("");
  };

  const rename = (id: string, name: string) => {
    setScene((current) => ({
      ...current,
      blocks: current.blocks.map((block) => (block.id === id ? { ...block, name } : block)),
    }));
  };

  const selectedBlock = selected?.kind === "block" ? blockById(selected.id) : undefined;
  const selectedWire = selected?.kind === "wire" ? scene.wires.find((wire) => wire.id === selected.id) : undefined;
  const proposed = scene.blocks.filter((block) => block.status === "proposed");
  const firstProposal = proposed[0];

  const note = selectedBlock
    ? selectedBlock.status === "proposed"
      ? "Proposed. Dashed is a suggestion; it enters the brief only when a person commits it."
      : "Committed. Solid ink is a decision: it is in the brief."
    : selectedWire
      ? `${selectedWire.rel} · ${selectedWire.status}. The relationship is part of the brief.`
      : proposed.length > 0
        ? `The ${firstProposal?.name ?? "queue"} is proposed. Commit it and the brief changes.`
        : "Everything is committed. That is the brief your agent receives.";

  const positions = scene.blocks.map((block) => {
    const left = gutter + block.x * aw;
    const top = gutter + block.y * ah;
    return { block, left, top };
  });

  const paths = scene.wires.flatMap((wire) => {
    const from = positions.find((item) => item.block.id === wire.from);
    const to = positions.find((item) => item.block.id === wire.to);
    if (!from || !to) return [];
    const acx = from.left + cw / 2;
    const acy = from.top + ch / 2;
    const bcx = to.left + cw / 2;
    const bcy = to.top + ch / 2;
    const horizontal = Math.abs(bcx - acx) >= Math.abs(bcy - acy);
    let start: { x: number; y: number };
    let end: { x: number; y: number };
    let d: string;
    let mid: { x: number; y: number };
    if (horizontal) {
      start = bcx >= acx ? { x: from.left + cw, y: acy } : { x: from.left, y: acy };
      end = bcx >= acx ? { x: to.left, y: bcy } : { x: to.left + cw, y: bcy };
      const mx = (start.x + end.x) / 2;
      d = `M ${start.x} ${start.y} H ${mx} V ${end.y} H ${end.x}`;
      mid = { x: mx, y: (start.y + end.y) / 2 };
    } else {
      start = bcy >= acy ? { x: acx, y: from.top + ch } : { x: acx, y: from.top };
      end = bcy >= acy ? { x: bcx, y: to.top } : { x: bcx, y: to.top + ch };
      const my = (start.y + end.y) / 2;
      d = `M ${start.x} ${start.y} V ${my} H ${end.x} V ${end.y}`;
      mid = { x: (start.x + end.x) / 2, y: my };
    }
    return [{ wire, d, start, end, mid }];
  });

  const pending = link ? positions.find((item) => item.block.id === link.from) : undefined;

  return (
    <div className={styles.wrap} id="canvas">
      <div className={styles.window}>
        <div className={styles.bar}>
          <span className={styles.room}>
            <span className={styles.roomMark} aria-hidden="true" />
            checkout flow
          </span>
          <span className={styles.barRight}>
            <span className={styles.live}>
              <i className={styles.pulse} aria-hidden="true" />
              Live
            </span>
            <span className={styles.zoom}>100%</span>
          </span>
        </div>

        <div className={styles.body}>
          <div className={styles.rail} role="toolbar" aria-label="Add a block" aria-orientation="vertical">
            {TYPES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.type}
                  type="button"
                  className={styles.tool}
                  onClick={() => addBlock(item.type)}
                  title={`Add a ${item.label.toLowerCase()}`}
                  aria-label={`Add a ${item.label.toLowerCase()}`}
                >
                  <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              );
            })}
            <span className={styles.railRule} aria-hidden="true" />
            <button type="button" className={styles.tool} onClick={reset} title="Reset the scene" aria-label="Reset the scene">
              <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <div
            ref={sheetRef}
            className={styles.sheet}
            onPointerMove={onSheetMove}
            onPointerUp={finishLink}
            onPointerCancel={finishLink}
            onKeyDown={(event) => {
              if (event.key === "Escape") setSelected(null);
            }}
          >
            <svg className={styles.wires} width={w} height={h} role="group" aria-label="Connectors">
              {paths.map((path) => {
                const fromName = blockById(path.wire.from)?.name ?? "block";
                const toName = blockById(path.wire.to)?.name ?? "block";
                const isSelected = selected?.kind === "wire" && selected.id === path.wire.id;
                return (
                  <g
                    key={path.wire.id}
                    data-status={path.wire.status}
                    data-selected={isSelected}
                    tabIndex={0}
                    role="button"
                    aria-label={`${fromName} ${path.wire.rel} ${toName}, ${path.wire.status}`}
                    onPointerEnter={() => setHoverWire(path.wire.id)}
                    onPointerLeave={() => setHoverWire((current) => (current === path.wire.id ? null : current))}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelected({ kind: "wire", id: path.wire.id });
                      }
                    }}
                  >
                    <path className={styles.wireHit} d={path.d} onPointerDown={() => setSelected({ kind: "wire", id: path.wire.id })} />
                    <path className={styles.wire} d={path.d} />
                    <circle className={styles.terminal} cx={path.start.x} cy={path.start.y} r={3} />
                    <circle className={styles.terminal} cx={path.end.x} cy={path.end.y} r={3} />
                  </g>
                );
              })}
              {pending && link ? (
                <line className={styles.pending} x1={pending.left + cw} y1={pending.top + ch / 2} x2={link.x} y2={link.y} />
              ) : null}
            </svg>

            {paths
              .filter(
                (path) =>
                  (selected?.kind === "wire" && selected.id === path.wire.id) || hoverWire === path.wire.id,
              )
              .map((path) => (
                <span
                  key={`label-${path.wire.id}`}
                  className={styles.wireLabel}
                  style={{ left: path.mid.x, top: path.mid.y } as CSSProperties}
                  aria-hidden="true"
                >
                  {path.wire.rel}
                </span>
              ))}

            {positions.map(({ block, left, top }) => {
              const Icon = ICONS[block.type];
              const isSelected = selected?.kind === "block" && selected.id === block.id;
              return (
                <button
                  key={block.id}
                  type="button"
                  className={styles.block}
                  data-status={block.status}
                  data-selected={isSelected}
                  data-drop={dropTarget === block.id}
                  style={{ left, top, width: cw, height: ch }}
                  onPointerDown={(event) => startDrag(event, block)}
                  onClick={() => selectBlock(block.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setSelected(null);
                      return;
                    }
                    const stepSize = event.shiftKey ? 0.05 : 0.015;
                    const moves: Record<string, [number, number]> = {
                      ArrowLeft: [-stepSize, 0],
                      ArrowRight: [stepSize, 0],
                      ArrowUp: [0, -stepSize],
                      ArrowDown: [0, stepSize],
                    };
                    const move = moves[event.key];
                    if (!move) return;
                    event.preventDefault();
                    setSelected({ kind: "block", id: block.id });
                    setScene((current) => ({
                      ...current,
                      blocks: current.blocks.map((item) =>
                        item.id === block.id
                          ? {
                              ...item,
                              x: Math.min(1, Math.max(0, item.x + move[0])),
                              y: Math.min(1, Math.max(0, item.y + move[1])),
                            }
                          : item,
                      ),
                    }));
                  }}
                >
                  <span className={styles.blockIcon} aria-hidden="true">
                    <Icon size={14} strokeWidth={1.5} />
                  </span>
                  <span className={styles.blockText}>
                    <span className={styles.blockKind}>
                      {LABELS[block.type]}
                      {block.status === "proposed" ? <span className={styles.blockTag}> · proposed</span> : null}
                    </span>
                    <span className={styles.blockName}>{block.name}</span>
                  </span>
                  <span
                    className={styles.port}
                    onPointerDown={(event) => startLink(event, block)}
                    aria-hidden="true"
                  />
                </button>
              );
            })}

            {scene.blocks.length === 0 ? (
              <p className={styles.empty}>Add a block from the rail to start the sheet.</p>
            ) : null}
          </div>
        </div>

        <div className={styles.strip}>
          {selectedBlock ? (
            <div className={styles.inspect}>
              <span className={styles.kindTag}>{LABELS[selectedBlock.type]}</span>
              <input
                className={styles.nameInput}
                value={selectedBlock.name}
                aria-label="Block name"
                onChange={(event) => rename(selectedBlock.id, event.target.value.slice(0, 40))}
              />
              <span className={styles.stateTag} data-status={selectedBlock.status}>
                {selectedBlock.status}
              </span>
              <label className={styles.linkTo}>
                <span className={styles.linkToLabel}>Link to</span>
                <select
                  className={styles.select}
                  value={linkTo}
                  onChange={(event) => setLinkTo(event.target.value)}
                  aria-label="Link to another block"
                >
                  <option value="">choose</option>
                  {scene.blocks
                    .filter((block) => block.id !== selectedBlock.id)
                    .map((block) => (
                      <option key={block.id} value={block.id}>
                        {block.name}
                      </option>
                    ))}
                </select>
              </label>
              <button
                type="button"
                className={styles.smallAction}
                onClick={() => connect(selectedBlock.id, linkTo)}
                disabled={!linkTo}
              >
                Connect
              </button>
              {selectedBlock.status === "proposed" ? (
                <button type="button" className={styles.smallAction} onClick={() => commit(selectedBlock.id)}>
                  <Check size={14} strokeWidth={2} aria-hidden="true" />
                  Commit
                </button>
              ) : null}
              <button
                type="button"
                className={styles.iconAction}
                onClick={() => removeBlock(selectedBlock.id)}
                aria-label={`Delete ${selectedBlock.name}`}
              >
                <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          ) : selectedWire ? (
            <div className={styles.inspect}>
              <span className={styles.kindTag}>Wire</span>
              <label className={styles.linkTo}>
                <span className={styles.linkToLabel}>Relation</span>
                <select
                  className={styles.select}
                  value={selectedWire.rel}
                  aria-label="Connector relationship"
                  onChange={(event) => {
                    const rel = event.target.value as Relation;
                    setScene((current) => ({
                      ...current,
                      wires: current.wires.map((wire) => (wire.id === selectedWire.id ? { ...wire, rel } : wire)),
                    }));
                  }}
                >
                  {RELATIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </label>
              <span className={styles.stateTag} data-status={selectedWire.status}>
                {selectedWire.status}
              </span>
              <button
                type="button"
                className={styles.iconAction}
                onClick={() => removeWire(selectedWire.id)}
                aria-label="Delete the wire"
              >
                <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <p className={styles.stripHint}>
              Drag to move. Drag a port to connect.
            </p>
          )}
        </div>

        <div className={styles.foot}>
          <p className={styles.note} aria-live="polite">
            {note}
          </p>
          <div className={styles.footActions}>
            <Button size="sm" variant="secondary" onClick={() => setBriefOpen(!briefOpen)}>
              {briefOpen ? "Hide brief" : "Read the brief"}
            </Button>
            <Button size="sm" onClick={() => firstProposal && commit(firstProposal.id)} disabled={!firstProposal}>
              Commit proposal
            </Button>
          </div>
        </div>

        {briefOpen ? (
          <div className={styles.brief} role="region" aria-label="Compiled brief">
            <div className={styles.briefBar}>
              <span className={styles.briefTitle}>AGENTS.md · compiled from committed items</span>
              <div className={styles.briefTools}>
                <button
                  type="button"
                  className={styles.smallAction}
                  onClick={() => {
                    void navigator.clipboard?.writeText(markdown).then(() => setCopied(true));
                  }}
                >
                  {copied ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <Copy size={14} strokeWidth={1.5} aria-hidden="true" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  className={styles.iconAction}
                  onClick={() => setBriefOpen(false)}
                  aria-label="Close the brief"
                >
                  <X size={14} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </div>
            <pre className={styles.briefBody}>{markdown || "Compiling…"}</pre>
          </div>
        ) : null}
      </div>
    </div>
  );
}
