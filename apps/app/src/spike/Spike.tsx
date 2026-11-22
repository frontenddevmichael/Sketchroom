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
  ArrowUpRight,
  Frame,
  Hand,
  Maximize2,
  Minimize2,
  Minus,
  MousePointer2,
  Pencil,
  Plus,
  Shapes,
  Share2,
  Type,
} from "lucide-react";
import {
  BLOCK_TYPE_LABELS,
  blockPatch,
  buildBlockAt,
  buildConnectorBetween,
  buildNoteAt,
  buildScene,
  buildTypedBlockAt,
} from "./scene";
import { CursorLayer, type CanvasView, type PresenceUser } from "../room/presence/CursorLayer";
import { BlockLayer } from "./BlockLayer";
import styles from "./spike.module.css";

const CanvasSurface = lazy(() => import("./CanvasSurface"));

type ToolType = AppState["activeTool"]["type"];
type CanvasTool = "selection" | "hand" | "text" | "arrow" | "freedraw" | "frame";

const tools: { type: CanvasTool; label: string; key: string; Icon: typeof Hand }[] = [
  { type: "selection", label: "Select", key: "V", Icon: MousePointer2 },
  { type: "hand", label: "Hand", key: "H", Icon: Hand },
  { type: "text", label: "Text", key: "T", Icon: Type },
  { type: "arrow", label: "Arrow", key: "A", Icon: ArrowUpRight },
  { type: "freedraw", label: "Pen", key: "P", Icon: Pencil },
  { type: "frame", label: "Frame", key: "F", Icon: Frame },
];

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
    },
    [],
  );

  const spec = useMemo(() => compile(elements as unknown as SrElement[]), [elements]);
  const markdown = useMemo(() => toMarkdown(spec, { roomName: title }), [spec, title]);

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
        <BlockLayer elements={elements} view={view} />
        <Suspense fallback={<p className={styles.loading}>Loading canvas</p>}>
          <CanvasSurface
            theme={theme}
            elements={scene.elements}
            onApi={handleApi}
            onSceneChange={handleScene}
          />
        </Suspense>
        <CursorLayer users={showChecks ? PRESENCE : []} view={view} />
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
        {tools.map(({ type, label, key, Icon }) => (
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
          aria-label="Add block (B)"
          title={showChecks ? "Add block (B)" : "Add a typed block (B)"}
          onClick={() => (showChecks ? addBlock() : setPaletteOpen(true))}
        >
          <Shapes size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <span className={styles.zoomReadout}>{Math.round(zoom * 100)}%</span>
      </nav>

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
          {BLOCK_TYPES.map((type) => (
            <li key={type}>
              <button
                type="button"
                className={styles.paletteItem}
                onClick={() => addTypedBlock(type)}
              >
                <span>{BLOCK_TYPE_LABELS[type]}</span>
                <span className={styles.mono}>{type}</span>
              </button>
            </li>
          ))}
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
          <span className={styles.mono}>{spec.components.length} components</span>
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
          {(
            [
              ["overview", "Overview"],
              ["components", "Components"],
              ["connections", "Connections"],
              ["screens", "Screens"],
              ["tasks", "Tasks"],
              ["export", "Export"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={panelTab === value}
              className={[styles.panelTab, panelTab === value ? styles.panelTabActive : ""]
                .filter(Boolean)
                .join(" ")}
              onClick={() => setPanelTab(value)}
            >
              {label}
            </button>
          ))}
        </div>

        {panelTab === "overview" ? (
          <section className={styles.panelSection}>
            <ul role="list" className={styles.list}>
              <li className={styles.check}>
                <span>Committed blocks</span>
                <span className={styles.mono}>{spec.components.length}</span>
              </li>
              <li className={styles.check}>
                <span>Connections</span>
                <span className={styles.mono}>{spec.connections.length}</span>
              </li>
              <li className={styles.check}>
                <span>Tasks</span>
                <span className={styles.mono}>{spec.tasks.length}</span>
              </li>
              <li className={styles.check}>
                <span>Proposed</span>
                <span className={styles.mono}>{spec.proposed.length}</span>
              </li>
            </ul>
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
            ) : (
              <p className={styles.panelNote}>No warnings. The plan compiles cleanly.</p>
            )}
          </section>
        ) : null}

        {panelTab === "components" ? (
          <section className={styles.panelSection}>
            <ul role="list" className={styles.list}>
              {spec.components.map((component) => (
                <li key={component.id} className={styles.component}>
                  <span className={styles.listRow}>
                    <span>{component.name}</span>
                    <span className={styles.mono}>{component.type}</span>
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
              {spec.connections.map((connection) => (
                <li key={connection.id} className={styles.connection}>
                  {connection.fromName} <span className={styles.mono}>{connection.rel}</span>{" "}
                  {connection.toName}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {panelTab === "screens" ? (
          <section className={styles.panelSection}>
            {spec.screens.length === 0 ? (
              <p className={styles.panelNote}>
                No committed screen blocks yet. Add a block of type screen.
              </p>
            ) : (
              <ul role="list" className={styles.list}>
                {spec.screens.map((screen) => (
                  <li key={screen.id} className={styles.component}>
                    <span>{screen.name}</span>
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
                  <span className={styles.listRow}>
                    <span>{task.title}</span>
                    <span className={styles.mono}>{task.id}</span>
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
