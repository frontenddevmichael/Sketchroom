import "@excalidraw/excalidraw/index.css";
import { useEffect, useRef } from "react";
import { Excalidraw, THEME } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { CANVAS_FONT } from "./scene";

export type CanvasSurfaceProps = {
  theme: "light" | "dark";
  elements: readonly OrderedExcalidrawElement[];
  /** Viewers watch the room but cannot change it (docs/01 section 3). */
  viewModeEnabled?: boolean;
  onApi: (api: ExcalidrawImperativeAPI | null) => void;
  onSceneChange: (elements: readonly OrderedExcalidrawElement[], appState: AppState) => void;
};

function token(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** The engine canvas, loaded lazily. All default chrome is hidden in spike.module.css. */
export default function CanvasSurface({
  theme,
  elements,
  viewModeEnabled = false,
  onApi,
  onSceneChange,
}: CanvasSurfaceProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  // The engine reads --color-selection off its container with getPropertyValue,
  // which neither resolves var() nor sees the wrapper, so set the resolved ink
  // value inline on the engine container itself.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const apply = () => {
      const container = host.querySelector<HTMLElement>(".excalidraw");
      if (!container) return false;
      container.style.setProperty("--color-selection", token("--ink"));
      return true;
    };
    if (apply()) return;
    // The engine mounts a tick after this component, so wait for its root.
    const observer = new MutationObserver(() => {
      if (apply()) observer.disconnect();
    });
    observer.observe(host, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [theme]);

  return (
    <div ref={hostRef} style={{ height: "100%" }}>
      <Excalidraw
        theme={theme === "dark" ? THEME.DARK : THEME.LIGHT}
        viewModeEnabled={viewModeEnabled}
        initialData={{
          elements,
          appState: {
            viewBackgroundColor: "transparent",
            currentItemRoughness: 0,
            currentItemFontFamily: CANVAS_FONT,
            currentItemStrokeColor: token("--ink"),
            currentItemBackgroundColor: "transparent",
            currentItemStrokeWidth: Number.parseFloat(token("--stroke")),
            currentItemStrokeStyle: "solid",
          },
        }}
        excalidrawAPI={onApi}
        onChange={(nextElements, appState) => onSceneChange(nextElements, appState)}
        renderTopRightUI={() => null}
        UIOptions={{
          canvasActions: {
            changeViewBackgroundColor: false,
            clearCanvas: false,
            export: false,
            loadScene: false,
            saveToActiveFile: false,
            toggleTheme: false,
            saveAsImage: false,
          },
          tools: { image: false },
        }}
      />
    </div>
  );
}
