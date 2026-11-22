import "@excalidraw/excalidraw/index.css";
import { Excalidraw, THEME } from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { CANVAS_FONT } from "./scene";

export type CanvasSurfaceProps = {
  theme: "light" | "dark";
  elements: readonly OrderedExcalidrawElement[];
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
  onApi,
  onSceneChange,
}: CanvasSurfaceProps) {
  return (
    <Excalidraw
      theme={theme === "dark" ? THEME.DARK : THEME.LIGHT}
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
  );
}
