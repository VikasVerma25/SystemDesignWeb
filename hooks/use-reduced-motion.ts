"use client";

import { useSyncExternalStore } from "react";
import { useAppStore } from "@/lib/storage/store";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

/**
 * True when motion should be reduced: the in-app setting wins ("reduce"/"full"),
 * otherwise the OS preference. Server render assumes reduced (safe default).
 */
export function useReducedMotion() {
  const os = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => true);
  const setting = useAppStore()?.state.settings.motion ?? "system";
  return setting === "system" ? os : setting === "reduce";
}
