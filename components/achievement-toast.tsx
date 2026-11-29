"use client";

import { Award, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CelebrationBurst } from "@/components/celebration-burst";
import { catalog } from "@/content";
import { CharacterArt } from "@/features/progress/character-card";
import { BADGES } from "@/lib/domain/badges";
import { acknowledgeLevel, CHARACTER_STAGES, pendingLevelUp } from "@/lib/domain/character";
import { dispatch, useAppStore } from "@/lib/storage/store";

type Notice = { badge: string } | { level: number };

/**
 * A small, polite notice when a badge is earned or the character levels up. One at a
 * time (level-ups first), auto-dismisses, never on page load, and off when gamification
 * is disabled. Level-ups are acknowledged in saved state, so they never replay.
 */
export function AchievementToast() {
  const snap = useAppStore();
  const seen = useRef<Set<string> | null>(null);
  const [queue, setQueue] = useState<Notice[]>([]);
  const ids = snap ? Object.keys(snap.state.badges).sort().join(",") : null;
  const enabled = snap?.state.settings.gamification ?? false;
  const level = snap ? (pendingLevelUp(snap.state, catalog)?.stage ?? null) : null;

  // Queue a level-up the render it appears (React's "adjust state on change" pattern).
  const [lastLevel, setLastLevel] = useState<number | null>(null);
  if (level !== lastLevel) {
    setLastLevel(level);
    if (level !== null && enabled) setQueue((q) => [{ level }, ...q]);
  }

  // Save the acknowledgement even with gamification off, so turning it on later doesn't replay old level-ups.
  useEffect(() => {
    if (level !== null) dispatch(acknowledgeLevel);
  }, [level]);

  useEffect(() => {
    if (ids === null) return;
    const current = new Set(ids ? ids.split(",") : []);
    if (seen.current === null) {
      seen.current = current; // first load: existing badges aren't "new"
      return;
    }
    const fresh = [...current].find((id) => !seen.current!.has(id));
    seen.current = current;
    if (fresh && enabled) setQueue((q) => [...q, { badge: fresh }]);
  }, [ids, enabled]);

  const notice = queue[0];
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const badge = notice && "badge" in notice ? BADGES.find((b) => b.id === notice.badge) : undefined;
  const stage = notice && "level" in notice ? CHARACTER_STAGES[notice.level - 1] : undefined;
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {(badge || stage) && (
        <div
          key={"badge" in notice ? notice.badge : `level-${notice.level}`}
          className="pointer-events-auto flex max-w-sm animate-in items-center gap-3 rounded-xl border bg-popover px-4 py-3 shadow-lg fade-in slide-in-from-bottom-4"
        >
          {stage ? (
            <span className="relative w-14 shrink-0">
              <CharacterArt stage={stage} className="sdp-pop bg-section-surface" />
              <CelebrationBurst count={12} distance={36} />
            </span>
          ) : (
            <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-warm text-warm-foreground">
              <Award className="sdp-pop size-5" aria-hidden />
              <CelebrationBurst count={10} distance={28} />
            </span>
          )}
          <p className="text-sm">
            {stage ? (
              <>
                <span className="block font-semibold">
                  Level up! Level {stage.stage} of {CHARACTER_STAGES.length}
                </span>
                <span className="text-muted-foreground">You&apos;re now a {stage.name}.</span>
              </>
            ) : (
              <>
                <span className="block font-semibold">Badge earned: {badge!.title}</span>
                <span className="text-muted-foreground">{badge!.description}</span>
              </>
            )}
          </p>
          <Button size="icon-sm" variant="ghost" aria-label="Dismiss" onClick={() => setQueue((q) => q.slice(1))}>
            <X />
          </Button>
        </div>
      )}
    </div>
  );
}
