import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { CaptureUpdateAction, reconcileElements } from "@excalidraw/excalidraw";
import { compile, type SrElement } from "@sketchroom/spec";
import { ArcsIcon, Button, Dialog, Input, Mark } from "@sketchroom/ui";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Frame,
  Hand,
  Maximize2,
  Minus,
  MousePointer2,
  Pencil,
  Plus,
  Shapes,
  Share2,
  Type,
} from "lucide-react";
import { buildBlockAt, buildScene } from "./scene";
import { CursorLayer, type CanvasView, type PresenceUser } from "../room/presence/CursorLayer";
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

export function Spike({ title = "Spike room", showChecks = true }: { title?: string; showChecks?: boolean }) {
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
      setZoom(appState.zoom.value);
      setTool(appState.activeTool.type);
      setView((current) => (sameView(current, viewOf(appState)) ? current : viewOf(appState)));
    },
    [],
  );

  const spec = useMemo(() => compile(elements as unknown as SrElement[]), [elements]);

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
          <button
            type="button"
            className={styles.shareButton}
            onClick={() => setShareOpen(true)}
          >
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
          title="Add block (B)"
          onClick={addBlock}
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
        footer={<Button variant="secondary" onClick={() => setShareOpen(false)}>Done</Button>}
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

      <div className={styles.zoomColumn} aria-label="Zoom">
        <button type="button" className={styles.zoomTile} aria-label="Zoom in" onClick={() => zoomBy(1.1)}>
          <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <span className={styles.zoomValue}>{Math.round(zoom * 100)}</span>
        <button type="button" className={styles.zoomTile} aria-label="Zoom out" onClick={() => zoomBy(0.9)}>
          <Minus size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <button type="button" className={styles.zoomTile} aria-label="Fit to content" onClick={fit}>
          <Maximize2 size={16} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      <aside className={styles.panel} aria-label="Spec" tabIndex={0}>
        <div className={styles.panelHead}>
          <h2 className={styles.panelTitle}>Spec</h2>
          <span className={styles.mono}>{spec.components.length} components</span>
        </div>

        <section className={styles.panelSection}>
          <h3 className={styles.panelLabel}>Components</h3>
          <ul role="list" className={styles.list}>
            {spec.components.map((component) => (
              <li key={component.id} className={styles.listRow}>
                <span>{component.name}</span>
                <span className={styles.mono}>{component.type}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.panelSection}>
          <h3 className={styles.panelLabel}>Connections</h3>
          <ul role="list" className={styles.list}>
            {spec.connections.map((connection) => (
              <li key={connection.id} className={styles.connection}>
                {connection.fromName} <span className={styles.mono}>{connection.rel}</span> {connection.toName}
              </li>
            ))}
          </ul>
        </section>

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
              <span className={styles.mono}>{checks.roughness === null ? "unread" : checks.roughness}</span>
            </li>
            <li className={styles.check}>
              <span>customData round-trip</span>
              <span className={styles.mono}>{checks.customData ? "pass" : "fail"}</span>
            </li>
            <li className={styles.check}>
              <span>reconcileElements exported</span>
              <span className={styles.mono}>{typeof reconcileElements === "function" ? "yes" : "no"}</span>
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
