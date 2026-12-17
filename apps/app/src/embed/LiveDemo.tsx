import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Spike } from "../spike/Spike";
import { acceptProposal, buildFixture, dismissProposal } from "./fixture";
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
export function LiveDemo() {
  const seed = useMemo(buildFixture, []);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const statusRef = useRef<DemoStatus>("open");
  const replyOrigin = useRef<string | null>(null);
  const fitted = useRef(false);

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
            : buildFixture();
      statusRef.current = nextStatus;
      api.updateScene({ elements: next, captureUpdate: CaptureUpdateAction.NEVER });
      if (action === "reset") {
        window.requestAnimationFrame(() => {
          api.scrollToContent(next, { fitToContent: true });
        });
      }
      post(statusMessage(nextStatus));
    },
    [post],
  );

  const handleApi = useCallback(
    (api: ExcalidrawImperativeAPI | null) => {
      apiRef.current = api;
      if (!api || fitted.current) return;
      fitted.current = true;
      // Frame the seeded graph once the engine has painted it.
      window.setTimeout(() => {
        api.scrollToContent(api.getSceneElements(), { fitToContent: true });
        post(statusMessage(statusRef.current));
      }, 300);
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
