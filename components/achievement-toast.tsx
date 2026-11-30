"use client";

import { Award, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CelebrationBurst, ConfettiRain } from "@/components/celebration-burst";
import { catalog } from "@/content";
import { CharacterArt, REPLAY_LEVEL_EVENT } from "@/features/progress/character-card";
import { BADGES } from "@/lib/domain/badges";
import { acknowledgeLevel, CHARACTER_STAGES, pendingLevelUp } from "@/lib/domain/character";
import { dispatch, useAppStore } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

/** `n` makes a replayed level-up a new notice, so it re-animates and restarts its timer. */
type Notice = { badge: string } | { level: number; n?: number };

/**
 * A polite notice when a badge is earned (small toast) or the character levels up (centred overlay). One at a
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

  // Clicking the character replays its current level-up (nothing is saved).
  useEffect(() => {
    const replay = (e: Event) => {
      const level = (e as CustomEvent<number>).detail;
      setQueue((q) => [{ level, n: Date.now() }, ...q.filter((x) => !("level" in x))]);
    };
    window.addEventListener(REPLAY_LEVEL_EVENT, replay);
    return () => window.removeEventListener(REPLAY_LEVEL_EVENT, replay);
  }, []);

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
  const dismiss = () => setQueue((q) => q.slice(1));
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 6000);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setQueue((q) => q.slice(1));
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [notice]);

  const badge = notice && "badge" in notice ? BADGES.find((b) => b.id === notice.badge) : undefined;
  const stage = notice && "level" in notice ? CHARACTER_STAGES[notice.level - 1] : undefined;
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {stage && (
        // Level-up: a centred overlay. Click anywhere or Escape closes it; it also times out.
        <div
          key={`level-${stage.stage}-${"n" in notice ? (notice.n ?? 0) : 0}`}
          onClick={dismiss}
          className="pointer-events-auto fixed inset-0 grid animate-in place-items-center overflow-hidden bg-background/70 p-4 backdrop-blur-sm fade-in"
        >
          <ConfettiRain />
          <div className="relative grid justify-items-center gap-2 text-center">
            <div className="relative w-70 sm:w-80">
              <span aria-hidden className="sdp-rays absolute -inset-16 rounded-full" />
              <span aria-hidden className="sdp-glow absolute -inset-8 rounded-full" />
              <CharacterArt stage={stage} className="sdp-pop" />
              <CelebrationBurst count={20} distance={150} size={9} />
              <CelebrationBurst count={16} distance={110} size={7} delay={200} />
              <CelebrationBurst count={24} distance={190} size={8} delay={420} />
            </div>
            <p className="sdp-rise mt-2 text-sm font-semibold tracking-wider text-section-ink uppercase">
              Level up! Level {stage.stage} of {CHARACTER_STAGES.length}
            </p>
            <p className="sdp-rise font-heading text-2xl font-bold sm:text-3xl">You&apos;re now a {stage.name}</p>
            {/* All stages; locked ones as solid silhouettes. Decorative: the heading already states the level. */}
            <div aria-hidden className="sdp-rise mt-4 flex flex-wrap justify-center gap-2">
              {CHARACTER_STAGES.map((s) => (
                <CharacterArt
                  key={s.stage}
                  stage={s}
                  className={cn(
                    "w-14 sm:w-16",
                    s.stage > stage.stage && "brightness-0 dark:drop-shadow-[0_0_1px_rgb(255_255_255/0.7)]",
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      )}
      {badge && (
        <div
          key={badge.id}
          className="pointer-events-auto flex max-w-sm animate-in items-center gap-3 rounded-xl border bg-popover px-4 py-3 shadow-lg fade-in slide-in-from-bottom-4"
        >
          <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-warm text-warm-foreground">
            <Award className="sdp-pop size-5" aria-hidden />
            <CelebrationBurst count={10} distance={28} />
          </span>
          <p className="text-sm">
            <span className="block font-semibold">Badge earned: {badge.title}</span>
            <span className="text-muted-foreground">{badge.description}</span>
          </p>
          <Button size="icon-sm" variant="ghost" aria-label="Dismiss" onClick={dismiss}>
            <X />
          </Button>
        </div>
      )}
    </div>
  );
}
