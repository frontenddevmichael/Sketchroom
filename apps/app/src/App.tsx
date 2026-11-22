import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@sketchroom/ui";
import { Kit } from "./routes/Kit";

// The canvas engine must never enter the kit or dashboard bundle.
const Spike = lazy(() => import("./spike/Spike").then((module) => ({ default: module.Spike })));

export function App() {
  return (
    <>
      <Routes>
        {/* Product routes arrive in B2 onwards. The shell exists so the kit is reachable. */}
        <Route path="/" element={<Navigate to="/dev/kit" replace />} />
        <Route path="/dev/kit" element={<Kit />} />
        <Route
          path="/spike"
          element={
            <Suspense fallback={null}>
              <Spike />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/dev/kit" replace />} />
      </Routes>
      <Toaster />
    </>
  );
}
