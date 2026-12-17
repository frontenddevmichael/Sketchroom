import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../excalidraw-assets";
import "@sketchroom/tokens/tokens.css";
import "@sketchroom/tokens/base.css";
import { LiveDemo } from "./LiveDemo";

const root = document.getElementById("root");
if (!root) throw new Error("Root element missing");

// The demo never issues a Convex query or mutation (every hook is skipped
// because no room id is set), but the product canvas calls the hooks, so it
// still needs a provider in the tree.
const convex = new ConvexReactClient(
  (import.meta.env.VITE_CONVEX_URL as string | undefined) ?? "https://demo.invalid",
);

createRoot(root).render(
  <StrictMode>
    <ConvexProvider client={convex}>
      <MemoryRouter initialEntries={["/embed"]}>
        <LiveDemo />
      </MemoryRouter>
    </ConvexProvider>
  </StrictMode>,
);
