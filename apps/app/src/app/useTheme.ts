import { useSyncExternalStore } from "react";
import { getTheme, subscribeTheme, type Theme } from "./theme";

/**
 * Reads the applied theme. The pre-paint script in index.html resolves it
 * before React mounts, so the first client snapshot is already correct.
 */
export function useTheme(): Theme {
  return useSyncExternalStore<Theme>(subscribeTheme, getTheme, () => "light");
}
