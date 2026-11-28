"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/storage/store";

/** Mirrors the motion setting onto <html data-motion> so CSS can honour it. */
export function MotionSync() {
  const motion = useAppStore()?.state.settings.motion ?? "system";
  useEffect(() => {
    document.documentElement.dataset.motion = motion;
  }, [motion]);
  return null;
}
