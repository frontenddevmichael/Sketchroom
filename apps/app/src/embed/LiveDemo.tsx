import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Suspense } from "react";
import { CursorLayer, type CanvasView, type PresenceUser } from "../room/presence/CursorLayer";
import { BlockLayer } from "../spike/BlockLayer";
import CanvasSurface from "../spike/CanvasSurface";
import {
  acceptProposal,
  buildFixture,
  dismissProposal,
  linkCounts,
} from "./fixture";
import {
  parseSiteMessage,
  reduceProposal,
  statusMessage,
  type DemoStatus,
  type ProposalAction,
} from "./proposal";
import styles from "./live-demo.module.css";

const FIT_PAD = 48;
const MAX_ZOOM = 1.2;

/** Two teammates already in checkout-v2, like the room the landing describes. */
const PRESENCE: PresenceUser[] = [
  {
    id: "maya",
    name: "Maya, design",
    x: 646,
    y: 356,
    style: "solid",
    step: 1,
    state: "active",
  },
  {
    id: "devon",
    name: "Devon, eng",
    x: 286,
    y: 286,
    style: "outlined",
    step: 2,
    state: "active",
  },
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

type Bounds = { minX: number; minY: number; maxX: number; maxY: number };

/** Bounds of the typed blocks: arrows stay inside them because they connect blocks. */
function boundsOf(elements: readonly OrderedExcalidrawElement[]): Bounds | null {
  let bounds: Bounds | null = null;
  for (const element of elements) {
    if (element.isDeleted) continue;
    const sr = element.customData?.sr as { kind?: string } | undefined;
    if (sr?.kind !== "block") continue;
    const minX = element.x;
    const minY = element.y;
    const maxX = element.x + element.width;
    const maxY = element.y + element.height;
    bounds = bounds
      ? {
          minX: Math.min(bounds.minX, minX),
          minY: Math.min(bounds.minY, minY),
          maxX: Math.max(bounds.maxX, maxX),
          maxY: Math.max(bounds.maxY, maxY),
        }
      : { minX, minY, maxX, maxY };
  }
  return bounds;
}

function fitToBounds(
  api: ExcalidrawImperativeAPI,
  elements: readonly OrderedExcalidrawElement[],
  host: HTMLElement | null,
): CanvasView | null {
  if (!host) return null;
  const width = host.clientWidth;
  const height = host.clientHeight;
  const bounds = boundsOf(elements);
  if (!bounds || width === 0 || height === 0) return null;
  const boundsWidth = bounds.maxX - bounds.minX;
  const boundsHeight = bounds.maxY - bounds.minY;
  const zoom = Math.min(
    (width - FIT_PAD * 2) / boundsWidth,
    (height - FIT_PAD * 2) / boundsHeight,
    MAX_ZOOM,
  );
  const state = api.getAppState();
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;
  const scrollX = (width / 2 - state.offsetLeft) / zoom - centerX;
  const scrollY = (height / 2 - state.offsetTop) / zoom - centerY;
  api.updateScene({
    appState: {
      scrollX,
      scrollY,
      zoom: { value: zoom as AppState["zoom"]["value"] },
    },
  });
  return viewOf(api.getAppState());
}

/**
 * The product's real canvas (same engine, BlockLayer, connectors and cursor
 * layer as a room) seeded with the checkout-v2 fixture. The landing drives the
 * proposal through postMessage; the canvas applies it and reports the status.
 */
export function LiveDemo() {
  const initial = useMemo(buildFixture, []);
  const [elements, setElements] = useState<readonly OrderedExcalidrawElement[]>(initial);
  const [view, setView] = useState<CanvasView>({
    scrollX: 0,
    scrollY: 0,
    zoom: 1,
    offsetLeft: 0,
    offsetTop: 0,
  });
  const [status, setStatus] = useState<DemoStatus>("open");
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const elementsRef = useRef(elements);
  const statusRef = useRef<DemoStatus>("open");
  const replyOrigin = useRef<string | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);

  const handleApi = useCallback((next: ExcalidrawImperativeAPI | null) => {
    setApi(next);
  }, []);

  const post = useCallback((message: unknown) => {
    if (window.parent === window) return;
    window.parent.postMessage(message, replyOrigin.current ?? "*");
  }, []);

  const handleScene = useCallback(
    (nextElements: readonly OrderedExcalidrawElement[], appState: AppState) => {
      elementsRef.current = nextElements;
      setElements(nextElements);
      const next = viewOf(appState);
      setView((current) => (sameView(current, next) ? current : next));
    },
    [],
  );

  const applyAction = useCallback(
    (action: ProposalAction) => {
      const current = statusRef.current;
      const nextStatus = reduceProposal(current, action);
      if (action !== "reset" && nextStatus === current) {
        post(statusMessage(current));
        return;
      }
      let next: OrderedExcalidrawElement[];
      if (action === "accept") next = acceptProposal(elementsRef.current);
      else if (action === "dismiss") next = dismissProposal(elementsRef.current);
      else next = buildFixture();
      statusRef.current = nextStatus;
      elementsRef.current = next;
      setStatus(nextStatus);
      setElements(next);
      if (api) {
        api.updateScene({ elements: next, captureUpdate: CaptureUpdateAction.NEVER });
        if (action === "reset") {
          const fitted = fitToBounds(api, next, hostRef.current);
          if (fitted) setView((current) => (sameView(current, fitted) ? current : fitted));
        }
      }
      post(statusMessage(nextStatus));
    },
    [api, post],
  );

  // Fit the fixture once the engine is ready, then introduce the demo to the landing.
  useEffect(() => {
    if (!api) return;
    const fitted = fitToBounds(api, elementsRef.current, hostRef.current);
    if (fitted) setView((current) => (sameView(current, fitted) ? current : fitted));
    post(statusMessage(statusRef.current));
  }, [api, post]);

  // Keep the demo framed when the landing card changes size (breakpoints, font load).
  useEffect(() => {
    const host = hostRef.current;
    if (!api || !host) return;
    const observer = new ResizeObserver(() => {
      const fitted = fitToBounds(api, elementsRef.current, host);
      if (fitted) setView((current) => (sameView(current, fitted) ? current : fitted));
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, [api]);

  // Proposal actions come from the landing; only the parent window may talk to us.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent) return;
      const message = parseSiteMessage(event.data);
      if (!message) return;
      if (message.type === "release") {
        const active = document.activeElement;
        if (active instanceof HTMLElement) active.blur();
        return;
      }
      replyOrigin.current = event.origin === "null" ? null : event.origin;
      applyAction(message.action);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [applyAction]);

  const links = useMemo(() => linkCounts(elements), [elements]);

  return (
    <main
      ref={hostRef}
      className={styles.shell}
      aria-label="Sketchroom live canvas demo"
      data-status={status}
    >
      <h1 className={styles.srOnly}>Live Sketchroom canvas demo</h1>
      <div className={styles.canvas}>
        <BlockLayer elements={elements} view={view} links={links} />
        <Suspense fallback={<p className={styles.loading}>Loading canvas</p>}>
          <CanvasSurface
            theme="light"
            elements={initial}
            onApi={handleApi}
            onSceneChange={handleScene}
          />
        </Suspense>
        <CursorLayer users={PRESENCE} view={view} />
      </div>
    </main>
  );
}
