"use client";

import { useState } from "react";
import { UserRound } from "lucide-react";
import { ProgressBar } from "@/components/progress-bar";
import { catalog } from "@/content";
import { CHARACTER_STAGES, characterStage, type CharacterStage } from "@/lib/domain/character";
import type { AppState } from "@/lib/domain/state";
import { cn } from "@/lib/utils";

/** The stage art, or a styled placeholder if the image is missing. Fixed ratio, so nothing jumps. */
export function CharacterArt({ stage, className }: { stage: CharacterStage; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const alt = `Your engineer at level ${stage.stage}, ${stage.name}: ${stage.look}`;
  return (
    <div className={cn("relative aspect-[16/17] overflow-hidden rounded-lg", className)}>
      {failed === stage.image ? (
        <div role="img" aria-label={alt} className="grid size-full place-items-center bg-section-surface text-section-ink">
          <span className="grid justify-items-center gap-1">
            <UserRound className="size-1/3 min-h-8 min-w-8" aria-hidden />
            <span className="text-xs font-semibold">Level {stage.stage}</span>
          </span>
        </div>
      ) : (
        // Static export: next/image would need the optimiser, and these are already sized WebP.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={stage.image}
          src={stage.image}
          alt={alt}
          width={512}
          height={544}
          className="size-full object-contain"
          onError={() => setFailed(stage.image)}
        />
      )}
    </div>
  );
}

/** The learner's character and how far it is to the next stage. Only shown when gamification is on. */
export function CharacterCard({ state, className }: { state: AppState; className?: string }) {
  const { current, next, done, of, remaining } = characterStage(state, catalog);
  return (
    <section aria-labelledby="character" className={cn("flex items-center gap-4 rounded-xl border bg-card p-4", className)}>
      <CharacterArt stage={current} className="w-24 shrink-0 bg-section-surface/60 sm:w-28" />
      <div className="grid min-w-0 flex-1 gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Level {current.stage} of {CHARACTER_STAGES.length}
        </p>
        <h2 id="character" className="font-heading text-xl font-bold">
          {current.name}
        </h2>
        {next ? (
          <>
            <ProgressBar value={done} max={of} label={`Progress to ${next.name}`} />
            <p className="text-sm text-muted-foreground">
              {remaining} more {remaining === 1 ? "topic" : "topics"} to reach {next.name}
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Top level reached: every required topic is complete.</p>
        )}
      </div>
    </section>
  );
}
