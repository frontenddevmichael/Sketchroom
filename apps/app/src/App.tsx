import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { RequireAuth } from "./app/RequireAuth";
import { Toaster } from "@sketchroom/ui";
import { Collection } from "./routes/Collection";
import { Credits } from "./routes/Credits";
import { Dashboard } from "./routes/Dashboard";
import { Kit } from "./routes/Kit";
import { NotFound } from "./routes/NotFound";
import { Settings } from "./routes/Settings";
import { SignIn } from "./routes/SignIn";

// The canvas engine must never enter the dashboard, settings or auth bundles.
const Spike = lazy(() => import("./spike/Spike").then((module) => ({ default: module.Spike })));
const Room = lazy(() => import("./routes/Room").then((module) => ({ default: module.Room })));

export function App() {
  return (
    <>
      <Routes>
        <Route
          path="/"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/shared"
          element={
            <RequireAuth>
              <Collection kind="shared" />
            </RequireAuth>
          }
        />
        <Route
          path="/archive"
          element={
            <RequireAuth>
              <Collection kind="archive" />
            </RequireAuth>
          }
        />
        <Route
          path="/credits"
          element={
            <RequireAuth>
              <Credits />
            </RequireAuth>
          }
        />
        <Route
          path="/settings"
          element={
            <RequireAuth>
              <Settings />
            </RequireAuth>
          }
        />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/dev/kit" element={<Kit />} />
        <Route
          path="/room/:roomId"
          element={
            <RequireAuth>
              <Suspense fallback={null}>
                <Room />
              </Suspense>
            </RequireAuth>
          }
        />
        <Route
          path="/spike"
          element={
            <Suspense fallback={null}>
              <Spike />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster />
    </>
  );
}
