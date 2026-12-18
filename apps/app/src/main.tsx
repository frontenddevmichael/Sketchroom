import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import "./excalidraw-assets";
import "@sketchroom/tokens/tokens.css";
import "@sketchroom/tokens/base.css";

const root = document.getElementById("root");
if (!root) throw new Error("Root element missing");

/** Router paths live under the Vite base (`/app/` in every environment). */
const basename = import.meta.env.BASE_URL.replace(/\/+$/, "") || "/";

const convexUrl = import.meta.env.VITE_CONVEX_URL as string | undefined;
if (!convexUrl) throw new Error("VITE_CONVEX_URL is not set; auth and sync need the Convex deployment URL");

const convex = new ConvexReactClient(convexUrl);

createRoot(root).render(
  <StrictMode>
    <ConvexAuthProvider client={convex}>
      <BrowserRouter basename={basename}>
        <App />
      </BrowserRouter>
    </ConvexAuthProvider>
  </StrictMode>,
);
