"use client";

import { Award, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { BADGES } from "@/lib/domain/badges";
import { useAppStore } from "@/lib/storage/store";

/**
 * A small, polite notice when a badge is earned. One at a time, auto-dismisses,
 * never on page load, and off when gamification is disabled.
 */
export function AchievementToast() {
  const snap = useAppStore();
  const seen = useRef<Set<string> | null>(null);
  const [badgeId, setBadgeId] = useState<string | null>(null);
  const ids = snap ? Object.keys(snap.state.badges).sort().join(",") : null;
  const enabled = snap?.state.settings.gamification ?? false;

  useEffect(() => {
    if (ids === null) return;
    const current = new Set(ids ? ids.split(",") : []);
    if (seen.current === null) {
      seen.current = current; // first load: existing badges aren't "new"
      return;
    }
    const fresh = [...current].find((id) => !seen.current!.has(id));
    seen.current = current;
    if (fresh && enabled) setBadgeId(fresh);
  }, [ids, enabled]);

  useEffect(() => {
    if (!badgeId) return;
    const t = setTimeout(() => setBadgeId(null), 6000);
    return () => clearTimeout(t);
  }, [badgeId]);

  const badge = BADGES.find((b) => b.id === badgeId);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {badge && (
        <div className="pointer-events-auto flex max-w-sm animate-in items-center gap-3 rounded-xl border bg-popover px-4 py-3 shadow-lg fade-in slide-in-from-bottom-4">
          <Award className="size-6 shrink-0 text-amber-500" aria-hidden />
          <p className="text-sm">
            <span className="block font-semibold">Badge earned: {badge.title}</span>
            <span className="text-muted-foreground">{badge.description}</span>
          </p>
          <Button size="icon-sm" variant="ghost" aria-label="Dismiss" onClick={() => setBadgeId(null)}>
            <X />
          </Button>
        </div>
      )}
    </div>
  );
}
