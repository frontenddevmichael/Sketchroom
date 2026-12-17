import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../excalidraw-assets";
import "@sketchroom/tokens/tokens.css";
import "@sketchroom/tokens/base.css";
import { LiveDemo } from "./LiveDemo";

const root = document.getElementById("root");
if (!root) throw new Error("Root element missing");

createRoot(root).render(
  <StrictMode>
    <LiveDemo />
  </StrictMode>,
);
