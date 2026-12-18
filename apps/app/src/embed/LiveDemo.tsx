import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Spike } from "../spike/Spike";
import {
  acceptProposal,
  buildFixture,
  buildPhoneFixture,
  dismissProposal,
  PHONE_LAYOUT_MAX_WIDTH,
} from "./fixture";
import {
  parseSiteMessage,
  reduceProposal,
  statusMessage,
  type DemoStatus,
  type ProposalAction,
} from "./proposal";

/**
 * Landing demo: the product's real canvas tool (Spike: tool dock, zoom, spec
 * panel, inspector, pointer and block layer) seeded with the checkout-v2
 * fixture. The landing drives the copilot proposal through postMessage; the
 * tool applies it and reports the resulting status back.
 */

type CanvasOffsets = { top: number; right: number; bottom: number; left: number };

/** Insets of the product chrome floating over the canvas, so fitted content
 *  lands in the clear area beside the inspector, header, dock and zoom rail. */
function chromeOffsets(): CanvasOffsets {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const box = (selector: string): DOMRect | null => {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 ? rect : null;
  };
  const head = box("main > header");
  const rail = box('aside[aria-label="Element properties"]');
  const dock = box('nav[aria-label="Tools"]');
  const zoom = box('div[aria-label="Zoom"]');
  const gap = 16;
  return {
    top: Math.round((head?.bottom ?? 0) + gap),
    right: Math.round(rail ? width - rail.left + gap : gap),
    bottom: Math.round(dock ? height - dock.top + gap : 72),
    left: Math.round(zoom ? zoom.right + gap : gap),
  };
}

function fitScene(api: ExcalidrawImperativeAPI, animate: boolean): boolean {
  const elements = api.getSceneElements();
  if (elements.length === 0) return false;
  api.scrollToContent(elements, {
    fitToContent: true,
    animate,
    canvasOffsets: chromeOffsets(),
  });
  return true;
}
export function LiveDemo() {
  const [narrow] = useState(() => window.innerWidth < PHONE_LAYOUT_MAX_WIDTH);
  const seed = useMemo(() => (narrow ? buildPhoneFixture() : buildFixture()), [narrow]);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const statusRef = useRef<DemoStatus>("open");
  const replyOrigin = useRef<string | null>(null);

  const post = useCallback((message: unknown) => {
    if (window.parent === window) return;
    window.parent.postMessage(message, replyOrigin.current ?? "*");
  }, []);

  const applyAction = useCallback(
    (action: ProposalAction) => {
      const api = apiRef.current;
      const current = statusRef.current;
      const nextStatus = reduceProposal(current, action);
      if (!api) return;
      if (action !== "reset" && nextStatus === current) {
        post(statusMessage(current));
        return;
      }
      const scene = api.getSceneElements();
      const next =
        action === "accept"
          ? acceptProposal(scene)
          : action === "dismiss"
            ? dismissProposal(scene)
            : narrow
              ? buildPhoneFixture()
              : buildFixture();
      statusRef.current = nextStatus;
      api.updateScene({ elements: next, captureUpdate: CaptureUpdateAction.NEVER });
      if (action === "reset") {
        window.requestAnimationFrame(() => {
          fitScene(api, true);
        });
      }
      post(statusMessage(nextStatus));
    },
    [post, narrow],
  );

  const handleApi = useCallback(
    (api: ExcalidrawImperativeAPI | null) => {
      apiRef.current = api;
      if (!api) return;
      // Excalidraw applies `initialData` after onMount, so the scene is still
      // empty here. Frame the seeded graph as soon as its elements land on
      // this API instance (StrictMode mounts one that is then discarded),
      // then report status to the site.
      let attempts = 0;
      const frame = () => {
        if (apiRef.current !== api) return;
        if (fitScene(api, false)) {
          post(statusMessage(statusRef.current));
          return;
        }
        attempts += 1;
        if (attempts > 120) {
          post(statusMessage(statusRef.current));
          return;
        }
        window.requestAnimationFrame(frame);
      };
      window.requestAnimationFrame(frame);
    },
    [post],
  );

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

  return (
    <Spike title="checkout-v2" showChecks={false} demo demoSeed={seed} onApi={handleApi} />
  );
}
