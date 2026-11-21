import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@sketchroom/ui";
import { Kit } from "./routes/Kit";

export function App() {
  return (
    <>
      <Routes>
        {/* Product routes arrive in B2 onwards. The shell exists so the kit is reachable. */}
        <Route path="/" element={<Navigate to="/dev/kit" replace />} />
        <Route path="/dev/kit" element={<Kit />} />
        <Route path="*" element={<Navigate to="/dev/kit" replace />} />
      </Routes>
      <Toaster />
    </>
  );
}
