"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/storage/store";

/** Mirrors the motion and celebration settings onto <html data-motion / data-celebrate> so CSS can honour them. */
export function MotionSync() {
  const settings = useAppStore()?.state.settings;
  const motion = settings?.motion ?? "system";
  const celebrate = settings?.gamification ?? true;
  useEffect(() => {
    document.documentElement.dataset.motion = motion;
    document.documentElement.dataset.celebrate = celebrate ? "on" : "off";
  }, [motion, celebrate]);
  return null;
}
