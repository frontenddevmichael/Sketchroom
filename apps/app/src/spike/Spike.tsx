import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { CaptureUpdateAction, reconcileElements } from "@excalidraw/excalidraw";
import {
  BLOCK_TYPES,
  RELATIONS,
  compile,
  toFiles,
  toMarkdown,
  type BlockType,
  type Relation,
  type SrData,
  type SrElement,
} from "@sketchroom/spec";
import { ArcsIcon, Button, Dialog, Input, Mark, Select, Textarea } from "@sketchroom/ui";
import { toast } from "sonner";
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Circle,
  Diamond,
  Download,
  Frame,
  Hand,
  ListChecks,
  Maximize2,
  Minimize2,
  Minus,
  Monitor,
  MousePointer2,
  Palette,
  Pencil,
  PieChart,
  Plus,
  Shapes,
  Share2,
  Square,
  StickyNote,
  Type,
  Waypoints,
} from "lucide-react";
import {
  BLOCK_TYPE_LABELS,
  blockPatch,
  buildBlockAt,
  buildConnectorBetween,
  buildNoteAt,
  buildScene,
  buildStickyAt,
  buildTypedBlockAt,
  readToken,
} from "./scene";
import { CursorLayer, type CanvasView, type PresenceUser } from "../room/presence/CursorLayer";
import { PointerTrail } from "./PointerTrail";
import { BlockLayer, TYPE_ICONS } from "./BlockLayer";
import styles from "./spike.module.css";

const CanvasSurface = lazy(() => import("./CanvasSurface"));

type ToolType = AppState["activeTool"]["type"];
type CanvasTool =
  | "selection"
  | "hand"
  | "text"
  | "arrow"
  | "rectangle"
  | "ellipse"
  | "diamond"
  | "freedraw"
  | "frame";

const tools: { type: CanvasTool; label: string; key: string; Icon: typeof Hand }[] = [
  { type: "selection", label: "Select", key: "V", Icon: MousePointer2 },
  { type: "hand", label: "Hand", key: "H", Icon: Hand },
  { type: "arrow", label: "Connect blocks", key: "A", Icon: ArrowUpRight },
  { type: "rectangle", label: "Rectangle", key: "R", Icon: Square },
  { type: "ellipse", label: "Ellipse", key: "O", Icon: Circle },
  { type: "diamond", label: "Diamond", key: "D", Icon: Diamond },
  { type: "text", label: "Text", key: "T", Icon: Type },
  { type: "freedraw", label: "Pen", key: "P", Icon: Pencil },
  { type: "frame", label: "Frame", key: "F", Icon: Frame },
];

/** Section rail: glyph-first, the label lives in the accessible name and tooltip. */
const SPEC_TABS = [
  { value: "overview", label: "Overview", Icon: PieChart },
  { value: "components", label: "Components", Icon: Boxes },
  { value: "connections", label: "Connections", Icon: Waypoints },
  { value: "screens", label: "Screens", Icon: Monitor },
  { value: "tasks", label: "Tasks", Icon: ListChecks },
  { value: "export", label: "Export", Icon: Download },
] as const;

/** Monochrome paint options. Hue is reserved for --danger, so these are ink steps. */
const STROKES = [
  { name: "Ink", token: "--ink" },
  { name: "Graphite", token: "--ink-2" },
  { name: "Mist", token: "--ink-3" },
] as const;

const FILLS = [
  { name: "None", token: "--transparent" },
  { name: "Paper", token: "--paper" },
  { name: "Tile", token: "--tile" },
  { name: "Surface", token: "--surface" },
  { name: "Ink", token: "--ink" },
] as const;

const WIDTHS = [
  { name: "Hairline", value: 1.25 },
  { name: "Medium", value: 1.75 },
  { name: "Bold", value: 2.5 },
] as const;

// Sample presence until Part 2 wires real collaborators.
const PRESENCE: PresenceUser[] = [
  { id: "viewer", name: "Viewer", x: 424, y: 250, style: "outlined", step: 2, state: "active" },
  { id: "reviewer", name: "Reviewer", x: 648, y: 472, style: "hatched", step: 3, state: "active" },
];

function viewOf(state: AppState): CanvasView {
  return {
    scrollX: state.scrollX,
    scrollY: state.scrollY,
    zoom: state.zoom.value,
    offsetLeft: state.offsetLeft,
    offsetTop: state.offsetTop,
  };
}

function sameView(a: CanvasView, b: CanvasView) {
  return (
    a.scrollX === b.scrollX &&
    a.scrollY === b.scrollY &&
    a.zoom === b.zoom &&
    a.offsetLeft === b.offsetLeft &&
    a.offsetTop === b.offsetTop
  );
}

function initialTheme(): "light" | "dark" {
  const requested = new URLSearchParams(window.location.search).get("theme");
  if (requested === "dark" || requested === "light") return requested;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function Spike({
  title = "Spike room",
  showChecks = true,
}: {
  title?: string;
  showChecks?: boolean;
}) {
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);
  const scene = useMemo(buildScene, []);
  const [elements, setElements] = useState<readonly OrderedExcalidrawElement[]>(scene.elements);
  const [zoom, setZoom] = useState(1);
  const [view, setView] = useState<CanvasView>({
    scrollX: 0,
    scrollY: 0,
    zoom: 1,
    offsetLeft: 0,
    offsetTop: 0,
  });
  const [tool, setTool] = useState<ToolType>("selection");
  const [added, setAdded] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("editor");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<
    "overview" | "components" | "connections" | "screens" | "tasks" | "export"
  >("overview");
  const [panelExpanded, setPanelExpanded] = useState(false);
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);
  const [relation, setRelationState] = useState<Relation>("calls");
  const [styleOpen, setStyleOpen] = useState(false);
  const [paint, setPaint] = useState<{ stroke: string; fill: string; width: number }>({
    stroke: "--ink",
    fill: "--transparent",
    width: 1.25,
  });
  const [custom, setCustom] = useState<{ stroke: string; fill: string }>(() => ({
    stroke: readToken("--ink"),
    fill: readToken("--tile"),
  }));
  const relationRef = useRef<Relation>("calls");
  relationRef.current = relation;
  const reconciling = useRef(false);
  const [checks, setChecks] = useState({
    roughness: null as number | null,
    customData: false,
    capture: "not read",
  });
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const handleApi = useCallback(
    (api: ExcalidrawImperativeAPI | null) => {
      apiRef.current = api;
      if (!api) return;
      const state = api.getAppState();
      setZoom(state.zoom.value);
      setTool(state.activeTool.type);
      setView((current) => (sameView(current, viewOf(state)) ? current : viewOf(state)));
      // The scene is applied after the API callback, so read it on the next tick.
      window.setTimeout(() => {
        const block = api.getSceneElements().find((element) => element.id === scene.blockId);
        const stored = block?.customData?.sr;
        setChecks({
          roughness: block?.roughness ?? null,
          customData: JSON.stringify(stored) === JSON.stringify(scene.customData),
          capture: CaptureUpdateAction.NEVER,
        });
      }, 0);
    },
    [scene],
  );

  const handleScene = useCallback(
    (next: readonly OrderedExcalidrawElement[], appState: AppState) => {
      setElements(next);
      const ids = Object.keys(appState.selectedElementIds);
      setSelectedIds((previous) =>
        previous.length === ids.length && ids.every((id, index) => previous[index] === id)
          ? previous
          : ids,
      );
      setZoom(appState.zoom.value);
      setTool(appState.activeTool.type);
      setView((current) => (sameView(current, viewOf(appState)) ? current : viewOf(appState)));

      if (reconciling.current) return;

      // Sticky notes are edited in the engine, but the spec reads sr.name, so
      // mirror the label text back into the structure data.
      const labels = new Map<string, string>();
      for (const element of next) {
        if (!element.isDeleted && element.type === "text" && element.containerId) {
          labels.set(element.containerId, element.text);
        }
      }
      let changed = false;
      let updated = next.map((element) => {
        const sr = element.customData?.sr as SrData | undefined;
        if (!sr || sr.kind !== "note") return element;
        const text = (element.type === "text" ? element.text : labels.get(element.id) ?? sr.name ?? "").trim();
        if (text === (sr.name ?? "")) return element;
        changed = true;
        return {
          ...element,
          customData: { ...element.customData, sr: { ...sr, name: text } },
        } as OrderedExcalidrawElement;
      });

      // An arrow drawn from one block to another becomes a typed connector with
      // the relation picked in the style panel.
      type Bindable = {
        startBinding?: { elementId: string } | null;
        endBinding?: { elementId: string } | null;
      };
      const loose = updated.filter(
        (element): element is OrderedExcalidrawElement & Bindable =>
          element.type === "arrow" && !element.isDeleted && !element.customData?.sr,
      );
      if (loose.length > 0) {
        const blocks = new Map(
          updated
            .filter((element) => (element.customData?.sr as SrData | undefined)?.kind === "block")
            .map((element) => [element.id, element]),
        );
        const converted = new Set<string>();
        const built: OrderedExcalidrawElement[] = [];
        let duplicate = false;
        for (const arrow of loose) {
          const from = arrow.startBinding?.elementId
            ? blocks.get(arrow.startBinding.elementId)
            : undefined;
          const to = arrow.endBinding?.elementId ? blocks.get(arrow.endBinding.elementId) : undefined;
          if (!from || !to || from.id === to.id) continue;
          const exists = updated.some((element) => {
            const sr = element.customData?.sr as SrData | undefined;
            if (sr?.kind !== "connector" || sr.rel !== relationRef.current) return false;
            const bindable = element as OrderedExcalidrawElement & Bindable;
            const start = bindable.startBinding?.elementId;
            const end = bindable.endBinding?.elementId;
            return (start === from.id && end === to.id) || (start === to.id && end === from.id);
          });
          converted.add(arrow.id);
          if (exists) {
            duplicate = true;
            continue;
          }
          built.push(
            ...buildConnectorBetween(from, to, relationRef.current, updated.length + built.length),
          );
        }
        if (duplicate) toast(`Those blocks already have a ${relationRef.current} connection`);
        if (converted.size > 0) {
          updated = [...updated.filter((element) => !converted.has(element.id)), ...built];
          changed = true;
        }
      }

      if (!changed) return;
      reconciling.current = true;
      apiRef.current?.updateScene({
        elements: updated,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      reconciling.current = false;
    },
    [],
  );

  const spec = useMemo(() => compile(elements as unknown as SrElement[]), [elements]);
  const markdown = useMemo(() => toMarkdown(spec, { roomName: title }), [spec, title]);
  const typeCounts = useMemo(() => {
    const counts = new Map<BlockType, number>();
    for (const component of spec.components) {
      counts.set(component.type, (counts.get(component.type) ?? 0) + 1);
    }
    return BLOCK_TYPES.filter((type) => counts.has(type)).map((type) => ({
      type,
      count: counts.get(type) ?? 0,
    }));
  }, [spec.components]);
  const typeByName = useMemo(
    () => new Map(spec.components.map((component) => [component.name, component.type])),
    [spec.components],
  );
  const links = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const connection of spec.connections) {
      counts[connection.from] = (counts[connection.from] ?? 0) + 1;
      counts[connection.to] = (counts[connection.to] ?? 0) + 1;
    }
    return counts;
  }, [spec.connections]);

  const downloadPack = () => {
    const files = toFiles(spec, { roomName: title });
    const bundle = Object.entries(files)
      .map(([path, body]) => `<!-- ${path} -->\n\n${body}`)
      .join("\n---\n\n");
    const name = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const blob = new Blob([bundle], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name || "sketchroom"}-spec-pack.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const selectedItem = useMemo(() => {
    // A connector reports its arrow and label together, so pick the owned item.
    for (const id of selectedIds) {
      const element = elements.find((item) => item.id === id && !item.isDeleted);
      const sr = element?.customData?.sr as SrData | undefined;
      if (element && sr && (sr.kind === "block" || sr.kind === "note")) {
        return { id: element.id, sr, kind: sr.kind };
      }
    }
    return null;
  }, [elements, selectedIds]);

  const connectTargets = useMemo(
    () =>
      elements
        .filter((element) => {
          if (element.isDeleted || element.id === selectedItem?.id) return false;
          const sr = element.customData?.sr as SrData | undefined;
          return sr?.kind === "block";
        })
        .map((element) => {
          const sr = element.customData?.sr as SrData;
          return { value: element.id, label: sr.name?.trim() || (sr.type ?? "block") };
        }),
    [elements, selectedItem?.id],
  );

  /** Writes a scene change and keeps the previous scene for a single-step undo. */
  const writeScene = (undoLabel: string | null, next: readonly OrderedExcalidrawElement[]) => {
    const api = apiRef.current;
    if (!api) return;
    const before = api.getSceneElements();
    api.updateScene({ elements: next, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
    if (!undoLabel) return;
    const toastId = toast(undoLabel, {
      duration: 8000,
      action: {
        label: "Undo",
        onClick: () => {
          const live = apiRef.current;
          if (!live) return;
          live.updateScene({ elements: before, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
          toast.dismiss(toastId);
        },
      },
    });
  };

  const patchBlock = (id: string, patch: Partial<SrData>) => {
    const api = apiRef.current;
    if (!api) return;
    const status = patch.status;
    const next = blockPatch(api.getSceneElements(), id, patch);
    writeScene(status ? (status === "committed" ? "Proposal accepted" : null) : null, next);
  };

  const patchNote = (id: string, name: string) => {
    const api = apiRef.current;
    if (!api) return;
    const next = api.getSceneElements().map((element) => {
      if (element.id !== id) return element;
      const sr = element.customData?.sr as SrData | undefined;
      if (!sr) return element;
      const customData = { ...element.customData, sr: { ...sr, name } };
      if (element.type !== "text") return { ...element, customData } as OrderedExcalidrawElement;
      // Text has no layout engine here: wrap width and grow the line count.
      const perLine = Math.max(8, Math.floor(element.width / (element.fontSize * 0.55)));
      const lines = Math.max(1, Math.ceil(name.length / perLine));
      return {
        ...element,
        text: name,
        originalText: name,
        height: Math.max(element.height, lines * element.fontSize * 1.25),
        customData,
      } as OrderedExcalidrawElement;
    });
    writeScene(null, next);
  };

  const deleteElement = (id: string, undoLabel: string) => {
    const api = apiRef.current;
    if (!api) return;
    const current = api.getSceneElements();
    const target = current.find((element) => element.id === id);
    const groups = new Set(target?.groupIds ?? []);
    type Bindable = {
      startBinding?: { elementId: string } | null;
      endBinding?: { elementId: string } | null;
    };
    const isLinear = (
      element: OrderedExcalidrawElement,
    ): element is OrderedExcalidrawElement & Bindable =>
      element.type === "arrow" || element.type === "line";
    // Arrows bound to the block go with it, including their own label groups.
    const boundGroups = new Set<string>();
    for (const element of current) {
      if (!isLinear(element)) continue;
      if (element.startBinding?.elementId !== id && element.endBinding?.elementId !== id) continue;
      for (const group of element.groupIds ?? []) boundGroups.add(group);
      boundGroups.add(element.id);
    }
    const next = current.map((element) => {
      const inGroup = [...groups, ...boundGroups].some(
        (group) => element.id === group || element.groupIds?.includes(group),
      );
      return inGroup ? ({ ...element, isDeleted: true } as OrderedExcalidrawElement) : element;
    });
    writeScene(undoLabel, next);
  };

  const connectBlocks = (toId: string, rel: Relation) => {
    const api = apiRef.current;
    if (!api || !selectedItem) return;
    const current = api.getSceneElements();
    const from = current.find((element) => element.id === selectedItem.id && !element.isDeleted);
    const to = current.find((element) => element.id === toId && !element.isDeleted);
    if (!from || !to) return;
    const duplicate = current.some((element) => {
      const sr = element.customData?.sr as SrData | undefined;
      if (element.isDeleted || sr?.kind !== "connector" || sr.rel !== rel) return false;
      if (element.type !== "arrow" && element.type !== "line") return false;
      const start = element.startBinding?.elementId;
      const end = element.endBinding?.elementId;
      return (start === from.id && end === to.id) || (start === to.id && end === from.id);
    });
    if (duplicate) {
      toast(`Those blocks already have a ${rel} connection`);
      return;
    }
    const arrow = buildConnectorBetween(from, to, rel, current.length);
    writeScene("Connection added", [...current, ...arrow]);
  };

  const addNote = () => {
    const api = apiRef.current;
    if (!api) return;
    const index = added + 1;
    setAdded(index);
    setPaletteOpen(false);
    writeScene(null, [...api.getSceneElements(), ...buildNoteAt(index)]);
  };

  const addTypedBlock = (type: BlockType) => {
    const api = apiRef.current;
    if (!api) return;
    const index = added + 1;
    setAdded(index);
    setPaletteOpen(false);
    writeScene(null, [...api.getSceneElements(), ...buildTypedBlockAt(type, index)]);
  };

  const addSticky = () => {
    const api = apiRef.current;
    if (!api) return;
    const index = added + 1;
    setAdded(index);
    writeScene("Note added", [...api.getSceneElements(), ...buildStickyAt(index)]);
  };

  const resolve = (name: string) => (name === "--transparent" ? "transparent" : readToken(name));

  /** Applies a paint choice to the selection and to the next shape drawn. */
  const applyPaint = (next: Partial<{ stroke: string; fill: string; width: number }>) => {
    const merged = { ...paint, ...next };
    setPaint(merged);
    const api = apiRef.current;
    if (!api) return;
    const selected = new Set(Object.keys(api.getAppState().selectedElementIds));
    const elements = api.getSceneElements().map((element) => {
      if (!selected.has(element.id)) return element;
      const sr = element.customData?.sr as SrData | undefined;
      // Blocks are drawn by BlockLayer; keep their state out of engine paint.
      if (sr?.kind === "block") return element;
      if (element.type === "text") {
        return { ...element, strokeColor: resolve(merged.stroke) } as OrderedExcalidrawElement;
      }
      return {
        ...element,
        strokeColor: resolve(merged.stroke),
        backgroundColor: resolve(merged.fill),
        strokeWidth: merged.width,
      } as OrderedExcalidrawElement;
    });
    api.updateScene({
      elements,
      appState: {
        currentItemStrokeColor: resolve(merged.stroke),
        currentItemBackgroundColor: resolve(merged.fill),
        currentItemStrokeWidth: merged.width,
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  /**
   * A person-chosen colour. Shapes take it in engine paint; typed blocks and
   * notes carry it in `sr.paint` because their card is drawn in the DOM. The
   * compiler ignores it, so colour never reaches the generated spec.
   */
  const paintCustom = (kind: "stroke" | "fill", value: string) => {
    setCustom((current) => ({ ...current, [kind]: value }));
    const api = apiRef.current;
    if (!api) return;
    const selected = new Set(Object.keys(api.getAppState().selectedElementIds));
    if (selected.size === 0) return;
    const elements = api.getSceneElements().map((element) => {
      if (!selected.has(element.id)) return element;
      const sr = element.customData?.sr as SrData | undefined;
      if (sr) {
        return {
          ...element,
          customData: { ...element.customData, sr: { ...sr, paint: { ...sr.paint, [kind]: value } } },
        } as OrderedExcalidrawElement;
      }
      return (
        kind === "stroke"
          ? { ...element, strokeColor: value }
          : { ...element, backgroundColor: value }
      ) as OrderedExcalidrawElement;
    });
    api.updateScene({ elements, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
  };

  /** Back to the system paint: token ink, no fill on shapes, no card paint. */
  const resetPaint = () => {
    const api = apiRef.current;
    if (!api) return;
    const selected = new Set(Object.keys(api.getAppState().selectedElementIds));
    const elements = api.getSceneElements().map((element) => {
      if (!selected.has(element.id)) return element;
      const sr = element.customData?.sr as SrData | undefined;
      if (sr) {
        if (!sr.paint) return element;
        const rest: SrData = { ...sr };
        delete rest.paint;
        return {
          ...element,
          customData: { ...element.customData, sr: rest },
        } as OrderedExcalidrawElement;
      }
      return {
        ...element,
        strokeColor: readToken("--ink"),
        backgroundColor: "transparent",
      } as OrderedExcalidrawElement;
    });
    api.updateScene({ elements, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
  };

  const applyRelation = (rel: Relation) => {
    setRelationState(rel);
    const api = apiRef.current;
    if (!api) return;
    const selected = new Set(Object.keys(api.getAppState().selectedElementIds));
    if (selected.size === 0) return;
    const elements = api.getSceneElements().map((element) => {
      const sr = element.customData?.sr as SrData | undefined;
      if (!selected.has(element.id) || sr?.kind !== "connector") return element;
      return {
        ...element,
        customData: { ...element.customData, sr: { ...sr, rel } },
      } as OrderedExcalidrawElement;
    });
    api.updateScene({ elements, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
  };

  const setActive = (type: CanvasTool) => {
    apiRef.current?.setActiveTool({ type });
    setTool(type);
  };

  const zoomBy = (factor: number) => {
    const api = apiRef.current;
    if (!api) return;
    const next = Math.min(4, Math.max(0.1, api.getAppState().zoom.value * factor));
    api.updateScene({ appState: { zoom: { value: next as AppState["zoom"]["value"] } } });
  };

  const addBlock = () => {
    const api = apiRef.current;
    if (!api) return;
    const index = added + 1;
    setAdded(index);
    api.updateScene({
      elements: [...api.getSceneElements(), ...buildBlockAt(index)],
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  const fit = () => {
    const api = apiRef.current;
    if (!api) return;
    api.scrollToContent(api.getSceneElements(), { fitToContent: true });
  };

  return (
    <main className={styles.shell}>
      <h1 className={styles.srOnly}>{title}</h1>
      <div className={styles.canvas}>
        <BlockLayer elements={elements} view={view} links={links} />
        <Suspense fallback={<p className={styles.loading}>Loading canvas</p>}>
          <CanvasSurface
            theme={theme}
            elements={scene.elements}
            onApi={handleApi}
            onSceneChange={handleScene}
          />
        </Suspense>
        <CursorLayer users={showChecks ? PRESENCE : []} view={view} />
        <PointerTrail />
      </div>

      <header className={styles.roomHead}>
        {showChecks ? (
          <Mark size={24} />
        ) : (
          <Link to="/" className={styles.backLink}>
            Rooms
          </Link>
        )}
        <span className={styles.roomName}>{title}</span>
        <span className={styles.saveTag}>Saved</span>
        <span className={styles.presence}>
          <ArcsIcon size={14} aria-hidden="true" />
          Live
        </span>
        {showChecks ? null : (
          <button type="button" className={styles.shareButton} onClick={() => setShareOpen(true)}>
            <Share2 size={14} strokeWidth={1.5} aria-hidden="true" />
            Share
          </button>
        )}
        <button
          type="button"
          className={styles.themeToggle}
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
        >
          {theme === "light" ? "Dark" : "Light"} theme
        </button>
      </header>

      <nav className={styles.dock} aria-label="Tools">
        {tools.slice(0, 3).map(({ type, label, key, Icon }) => (
          <button
            key={type}
            type="button"
            className={styles.toolTile}
            aria-pressed={tool === type}
            aria-label={`${label} (${key})`}
            title={`${label} (${key})`}
            onClick={() => setActive(type)}
          >
            <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        ))}
        <span className={styles.dockRule} aria-hidden="true" />
        {tools.slice(3, 6).map(({ type, label, key, Icon }) => (
          <button
            key={type}
            type="button"
            className={styles.toolTile}
            aria-pressed={tool === type}
            aria-label={`${label} (${key})`}
            title={`${label} (${key})`}
            onClick={() => setActive(type)}
          >
            <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        ))}
        <span className={styles.dockRule} aria-hidden="true" />
        {tools.slice(6).map(({ type, label, key, Icon }) => (
          <button
            key={type}
            type="button"
            className={styles.toolTile}
            aria-pressed={tool === type}
            aria-label={`${label} (${key})`}
            title={`${label} (${key})`}
            onClick={() => setActive(type)}
          >
            <Icon size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        ))}
        <span className={styles.dockRule} aria-hidden="true" />
        <button
          type="button"
          className={styles.toolTile}
          aria-label="Add sticky note (N)"
          title="Add sticky note (N)"
          onClick={addSticky}
        >
          <StickyNote size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.toolTile}
          aria-label="Add block (B)"
          title={showChecks ? "Add block (B)" : "Add a typed block (B)"}
          onClick={() => (showChecks ? addBlock() : setPaletteOpen(true))}
        >
          <Shapes size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.toolTile}
          aria-pressed={styleOpen}
          aria-label="Canvas style"
          title="Canvas style: paint, width, relation"
          onClick={() => setStyleOpen(true)}
        >
          <Palette size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <span className={styles.zoomReadout}>{Math.round(zoom * 100)}%</span>
      </nav>

      <Dialog
        open={styleOpen}
        onOpenChange={setStyleOpen}
        title="Canvas style"
        description="Applies to the selection and to the next shape you draw."
        footer={
          <Button variant="secondary" onClick={() => setStyleOpen(false)}>
            Done
          </Button>
        }
      >
        <div className={styles.styleBody}>
          <fieldset className={styles.styleGroup}>
            <legend className={styles.styleLegend}>Stroke</legend>
            <div className={styles.swatchRow}>
              {STROKES.map((option) => (
                <button
                  key={option.token}
                  type="button"
                  className={styles.swatch}
                  aria-pressed={paint.stroke === option.token}
                  aria-label={`Stroke ${option.name}`}
                  onClick={() => applyPaint({ stroke: option.token })}
                >
                  <span
                    className={styles.swatchDot}
                    style={{ background: readToken(option.token) }}
                  />
                  {option.name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className={styles.styleGroup}>
            <legend className={styles.styleLegend}>Fill</legend>
            <div className={styles.swatchRow}>
              {FILLS.map((option) => (
                <button
                  key={option.token}
                  type="button"
                  className={styles.swatch}
                  aria-pressed={paint.fill === option.token}
                  aria-label={`Fill ${option.name}`}
                  onClick={() => applyPaint({ fill: option.token })}
                >
                  <span
                    className={styles.swatchDot}
                    data-empty={option.token === "--transparent"}
                    style={{
                      background:
                        option.token === "--transparent" ? "transparent" : readToken(option.token),
                    }}
                  />
                  {option.name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className={styles.styleGroup}>
            <legend className={styles.styleLegend}>Custom colour</legend>
            <div className={styles.colorRow}>
              <label className={styles.colorField}>
                <span>Stroke</span>
                <input
                  type="color"
                  value={custom.stroke}
                  onChange={(event) => paintCustom("stroke", event.target.value)}
                />
              </label>
              <label className={styles.colorField}>
                <span>Fill</span>
                <input
                  type="color"
                  value={custom.fill}
                  onChange={(event) => paintCustom("fill", event.target.value)}
                />
              </label>
              <Button size="sm" variant="secondary" onClick={resetPaint}>
                Reset
              </Button>
            </div>
            <p className={styles.styleHint}>
              Saved on the element. Blocks, notes and shapes take it; the compiled spec stays
              colour-free.
            </p>
          </fieldset>
          <fieldset className={styles.styleGroup}>
            <legend className={styles.styleLegend}>Width</legend>
            <div className={styles.swatchRow}>
              {WIDTHS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={styles.swatch}
                  aria-pressed={paint.width === option.value}
                  onClick={() => applyPaint({ width: option.value })}
                >
                  <span
                    className={styles.swatchBar}
                    style={{ height: option.value }}
                    aria-hidden="true"
                  />
                  {option.name}
                </button>
              ))}
            </div>
          </fieldset>
          <Select
            label="Connector relation"
            value={relation}
            onChange={(event) => applyRelation(event.target.value as Relation)}
            options={RELATIONS.map((value) => ({ value, label: value }))}
            hint="Used by a new connection and applied to selected connectors."
          />
        </div>
      </Dialog>

      <Dialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        title="Share this room"
        description="Invites send when the backend and email sender are connected."
        footer={
          <Button variant="secondary" onClick={() => setShareOpen(false)}>
            Done
          </Button>
        }
      >
        <div className={styles.shareBody}>
          <Input
            label="Invite by email"
            type="email"
            placeholder="teammate@studio.com"
            value={inviteEmail}
            onChange={(event) => setInviteEmail(event.target.value)}
          />
          <div className={styles.roleGroup} role="group" aria-label="Invite role">
            {(["editor", "viewer"] as const).map((role) => (
              <Button
                key={role}
                size="sm"
                variant={inviteRole === role ? "primary" : "secondary"}
                aria-pressed={inviteRole === role}
                onClick={() => setInviteRole(role)}
              >
                {role === "editor" ? "Editor" : "Viewer"}
              </Button>
            ))}
          </div>
          <Button disabled>Send invite</Button>
          <Button
            variant="secondary"
            onClick={() => {
              void navigator.clipboard?.writeText(window.location.href);
              toast("Room link copied");
            }}
          >
            Copy room link
          </Button>
          <p className={styles.shareNote}>
            No members yet. Sign-in connects members, roles and presence.
          </p>
        </div>
      </Dialog>

      <Dialog
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        title="Add to the canvas"
        description="Pick the type. It is committed and appears in the spec immediately."
      >
        <ul role="list" className={styles.palette}>
          {BLOCK_TYPES.map((type) => {
            const Icon = TYPE_ICONS[type];
            return (
              <li key={type}>
                <button
                  type="button"
                  className={styles.paletteItem}
                  onClick={() => addTypedBlock(type)}
                >
                  <span className={styles.paletteLabel}>
                    <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
                    {BLOCK_TYPE_LABELS[type]}
                  </span>
                </button>
              </li>
            );
          })}
          <li>
            <button type="button" className={styles.paletteItem} onClick={addNote}>
              <span>Requirement note</span>
              <span className={styles.mono}>note</span>
            </button>
          </li>
        </ul>
      </Dialog>

      {!showChecks && selectedItem?.kind === "block" ? (
        <BlockInspector
          key={selectedItem.id}
          sr={selectedItem.sr}
          targets={connectTargets}
          onPatch={(patch) => patchBlock(selectedItem.id, patch)}
          onDelete={() =>
            deleteElement(
              selectedItem.id,
              selectedItem.sr.status === "proposed" ? "Proposal rejected" : "Block deleted",
            )
          }
          onConnect={(toId, rel) => connectBlocks(toId, rel)}
        />
      ) : null}

      {!showChecks && selectedItem?.kind === "note" ? (
        <NoteInspector
          key={selectedItem.id}
          sr={selectedItem.sr}
          onPatch={(name) => patchNote(selectedItem.id, name)}
          onDelete={() => deleteElement(selectedItem.id, "Note deleted")}
        />
      ) : null}

      <div className={styles.zoomColumn} aria-label="Zoom">
        <button
          type="button"
          className={styles.zoomTile}
          aria-label="Zoom in"
          onClick={() => zoomBy(1.1)}
        >
          <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <span className={styles.zoomValue}>{Math.round(zoom * 100)}</span>
        <button
          type="button"
          className={styles.zoomTile}
          aria-label="Zoom out"
          onClick={() => zoomBy(0.9)}
        >
          <Minus size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <button type="button" className={styles.zoomTile} aria-label="Fit to content" onClick={fit}>
          <Maximize2 size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      <aside
        className={[styles.panel, panelExpanded ? styles.panelExpanded : ""]
          .filter(Boolean)
          .join(" ")}
        aria-label="Spec"
        tabIndex={0}
      >
        <div className={styles.panelHead}>
          <h2 className={styles.panelTitle}>Spec</h2>
          <span className={styles.stateChip} data-flag={spec.warnings.length > 0}>
            <span className={styles.stateDot} aria-hidden="true" />
            {spec.warnings.length > 0
              ? `${spec.warnings.length} ${spec.warnings.length === 1 ? "warning" : "warnings"}`
              : "Clean"}
          </span>
          <button
            type="button"
            className={styles.panelToggle}
            aria-pressed={panelExpanded}
            aria-label={panelExpanded ? "Collapse spec" : "Expand spec"}
            title={panelExpanded ? "Collapse spec" : "Expand spec"}
            onClick={() => setPanelExpanded(!panelExpanded)}
          >
            {panelExpanded ? (
              <Minimize2 size={15} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Maximize2 size={15} strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>

        <div className={styles.panelTabs} role="tablist" aria-label="Spec sections">
          {SPEC_TABS.map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={panelTab === value}
              aria-label={label}
              title={label}
              className={styles.panelTab}
              onClick={() => setPanelTab(value)}
            >
              <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          ))}
        </div>

        {panelTab === "overview" ? (
          <section className={styles.panelSection}>
            <div className={styles.panelViz}>
              <CompositionGauge
                committed={spec.components.length}
                proposed={spec.proposed.length}
              />
              <ul role="list" className={styles.legend}>
                <li className={styles.legendRow}>
                  <span className={styles.legendDot} aria-hidden="true" />
                  <span>Committed</span>
                  <span className={styles.legendNum}>{spec.components.length}</span>
                </li>
                <li className={styles.legendRow}>
                  <span className={styles.legendDot} data-draft="true" aria-hidden="true" />
                  <span>Proposed</span>
                  <span className={styles.legendNum}>{spec.proposed.length}</span>
                </li>
                <li className={styles.legendRow}>
                  <Waypoints
                    className={styles.legendGlyph}
                    size={13}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span>Links</span>
                  <span className={styles.legendNum}>{spec.connections.length}</span>
                </li>
                <li className={styles.legendRow}>
                  <ListChecks
                    className={styles.legendGlyph}
                    size={13}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span>Tasks</span>
                  <span className={styles.legendNum}>{spec.tasks.length}</span>
                </li>
              </ul>
            </div>
            {typeCounts.length > 0 ? (
              <ul role="list" aria-label="Blocks by type" className={styles.typeStrip}>
                {typeCounts.map(({ type, count }) => {
                  const Icon = TYPE_ICONS[type];
                  return (
                    <li key={type} className={styles.typeChip}>
                      <Icon size={13} strokeWidth={1.5} aria-hidden="true" />
                      <span aria-hidden="true">{count}</span>
                      <span className={styles.srOnly}>{`${BLOCK_TYPE_LABELS[type]}: ${count}`}</span>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            {spec.warnings.length > 0 ? (
              <ul role="list" className={styles.list}>
                {spec.warnings.map((warning) => (
                  <li
                    key={`${warning.code}-${warning.elementId ?? warning.message}`}
                    className={styles.warning}
                  >
                    {warning.message}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        {panelTab === "components" ? (
          <section className={styles.panelSection}>
            <ul role="list" className={styles.list}>
              {spec.components.map((component) => (
                <li key={component.id} className={styles.component}>
                  <span className={styles.compHead}>
                    <span className={styles.glyphTile}>
                      {(() => {
                        const Icon = TYPE_ICONS[component.type];
                        return <Icon size={14} strokeWidth={1.5} aria-hidden="true" />;
                      })()}
                    </span>
                    <span>{component.name}</span>
                  </span>
                  {component.responsibility ? (
                    <span className={styles.componentNote}>{component.responsibility}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {panelTab === "connections" ? (
          <section className={styles.panelSection}>
            <ul role="list" className={styles.list}>
              {spec.connections.map((connection) => {
                const From = TYPE_ICONS[typeByName.get(connection.fromName) ?? "service"];
                const To = TYPE_ICONS[typeByName.get(connection.toName) ?? "service"];
                return (
                  <li key={connection.id} className={styles.connection}>
                    <span className={styles.connName}>
                      <From size={13} strokeWidth={1.5} aria-hidden="true" />
                      {connection.fromName}
                    </span>
                    <ArrowRight
                      className={styles.connArrow}
                      size={13}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span className={styles.connRel}>{connection.rel}</span>
                    <span className={styles.connName}>
                      {connection.toName}
                      <To size={13} strokeWidth={1.5} aria-hidden="true" />
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {panelTab === "screens" ? (
          <section className={styles.panelSection}>
            {spec.screens.length === 0 ? (
              <p className={styles.panelNote}>
                No committed screens yet. Add a block of type screen.
              </p>
            ) : (
              <ul role="list" className={styles.list}>
                {spec.screens.map((screen) => (
                  <li key={screen.id} className={styles.component}>
                    <span className={styles.compHead}>
                      <span className={styles.glyphTile}>
                        <Monitor size={14} strokeWidth={1.5} aria-hidden="true" />
                      </span>
                      <span>{screen.name}</span>
                    </span>
                    {screen.responsibility ? (
                      <span className={styles.componentNote}>{screen.responsibility}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}

        {panelTab === "tasks" ? (
          <section className={styles.panelSection}>
            <p className={styles.panelNote}>
              Derived from the canvas on every change; check-off lives in your own tracker.
            </p>
            <ul role="list" className={styles.list}>
              {spec.tasks.map((task) => (
                <li key={task.id} className={styles.component}>
                  <span className={styles.compHead}>
                    <span className={styles.taskMark} aria-hidden="true" />
                    <span>{task.title}</span>
                  </span>
                  {task.detail ? <span className={styles.componentNote}>{task.detail}</span> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {panelTab === "export" ? (
          <section className={styles.panelSection}>
            <div className={styles.exportActions}>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  void navigator.clipboard?.writeText(markdown);
                  toast("Spec copied");
                }}
              >
                Copy Markdown
              </Button>
              <Button size="sm" variant="secondary" onClick={downloadPack}>
                Download pack
              </Button>
            </div>
            <pre className={styles.export}>{markdown}</pre>
          </section>
        ) : null}

        {spec.proposed.length > 0 ? (
          <section className={styles.panelSection}>
            <h3 className={styles.panelLabel}>Proposed</h3>
            <ul role="list" className={styles.list}>
              {spec.proposed.map((item) => (
                <li key={item.id} className={styles.proposed}>
                  {item.name}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {showChecks ? (
          <section className={styles.panelSection}>
            <h3 className={styles.panelLabel}>Spike checks</h3>
            <ul role="list" className={styles.list}>
              <li className={styles.check}>
                <span>New element roughness</span>
                <span className={styles.mono}>
                  {checks.roughness === null ? "unread" : checks.roughness}
                </span>
              </li>
              <li className={styles.check}>
                <span>customData round-trip</span>
                <span className={styles.mono}>{checks.customData ? "pass" : "fail"}</span>
              </li>
              <li className={styles.check}>
                <span>reconcileElements exported</span>
                <span className={styles.mono}>
                  {typeof reconcileElements === "function" ? "yes" : "no"}
                </span>
              </li>
              <li className={styles.check}>
                <span>captureUpdate</span>
                <span className={styles.mono}>{checks.capture}</span>
              </li>
              <li className={styles.check}>
                <span>Asset path</span>
                <span className={styles.mono}>/excalidraw-assets/</span>
              </li>
            </ul>
          </section>
        ) : null}
      </aside>
    </main>
  );
}

/** Committed ink against dashed draft: the whole plan as one ring. */
function CompositionGauge({ committed, proposed }: { committed: number; proposed: number }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const total = committed + proposed;
  const share = total === 0 ? 0 : committed / total;

  return (
    <svg
      className={styles.gauge}
      viewBox="0 0 88 88"
      role="img"
      aria-label={`${committed} committed, ${proposed} proposed`}
    >
      <circle className={styles.gaugeTrack} cx="44" cy="44" r={radius} />
      <circle
        className={styles.gaugeValue}
        cx="44"
        cy="44"
        r={radius}
        transform="rotate(-90 44 44)"
        strokeDasharray={`${circumference * share} ${circumference}`}
      />
      {proposed > 0 ? (
        <circle
          className={styles.gaugeDraft}
          cx="44"
          cy="44"
          r={radius}
          transform="rotate(-90 44 44)"
          strokeDasharray={`${circumference * (1 - share)} ${circumference}`}
          strokeDashoffset={-circumference * share}
        />
      ) : null}
      <text
        className={styles.gaugeTotal}
        x="44"
        y="44"
        textAnchor="middle"
        dominantBaseline="central"
      >
        {total}
      </text>
    </svg>
  );
}

function BlockInspector({
  sr,
  targets,
  onPatch,
  onDelete,
  onConnect,
}: {
  sr: SrData;
  targets: { value: string; label: string }[];
  onPatch: (patch: Partial<SrData>) => void;
  onDelete: () => void;
  onConnect: (toId: string, rel: Relation) => void;
}) {
  const [name, setName] = useState(sr.name ?? "");
  const [responsibility, setResponsibility] = useState(sr.responsibility ?? "");
  const [target, setTarget] = useState(targets[0]?.value ?? "");
  const [rel, setRel] = useState<Relation>("calls");
  const proposed = sr.status === "proposed";
  const targetValue = targets.some((option) => option.value === target)
    ? target
    : (targets[0]?.value ?? "");

  return (
    <aside className={styles.inspector} aria-label="Block details">
      <div className={styles.inspectorHead}>
        <span className={styles.inspectorType}>{sr.type ?? "block"}</span>
        <span className={styles.mono}>{proposed ? "proposed" : "committed"}</span>
      </div>
      <Input
        label="Name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onBlur={() => onPatch({ name: name.trim() || (sr.type ?? "block") })}
      />
      <Input
        label="Responsibility"
        value={responsibility}
        onChange={(event) => setResponsibility(event.target.value)}
        onBlur={() => onPatch({ responsibility })}
      />
      <div className={styles.inspectorSection}>
        <span className={styles.inspectorLabel}>Connection</span>
        {targets.length === 0 ? (
          <p className={styles.inspectorHint}>
            Add another block to connect this one. Deleting a block also removes its connections.
          </p>
        ) : (
          <>
            <Select
              label="To block"
              value={targetValue}
              onChange={(event) => setTarget(event.target.value)}
              options={targets}
            />
            <Select
              label="Relation"
              value={rel}
              onChange={(event) => setRel(event.target.value as Relation)}
              options={RELATIONS.map((relation) => ({ value: relation, label: relation }))}
            />
            <Button size="sm" variant="secondary" onClick={() => onConnect(targetValue, rel)}>
              Add connection
            </Button>
          </>
        )}
      </div>
      <div className={styles.inspectorActions}>
        {proposed ? (
          <>
            <Button size="sm" onClick={() => onPatch({ status: "committed" })}>
              Accept
            </Button>
            <Button size="sm" variant="secondary" onClick={onDelete}>
              Reject
            </Button>
          </>
        ) : (
          <Button size="sm" variant="danger" onClick={onDelete}>
            Delete block
          </Button>
        )}
      </div>
    </aside>
  );
}

function NoteInspector({
  sr,
  onPatch,
  onDelete,
}: {
  sr: SrData;
  onPatch: (name: string) => void;
  onDelete: () => void;
}) {
  const [text, setText] = useState(sr.name ?? "");

  return (
    <aside className={styles.inspector} aria-label="Note details">
      <div className={styles.inspectorHead}>
        <span className={styles.inspectorType}>Requirement note</span>
        <span className={styles.mono}>{sr.status}</span>
      </div>
      <Textarea
        label="Requirement"
        rows={3}
        maxLength={120}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onPatch(event.target.value);
        }}
        onBlur={() => onPatch(text.trim())}
        hint="One spec line. Empty notes are reported as a warning."
      />
      <div className={styles.inspectorActions}>
        <Button size="sm" variant="danger" onClick={onDelete}>
          Delete note
        </Button>
      </div>
    </aside>
  );
}
