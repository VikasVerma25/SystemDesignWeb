"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/progress-bar";
import type { Topic } from "@/content/schema";
import { isUnitComplete, topicProgress } from "@/lib/domain/progress";
import { firstIncompleteUnit } from "@/lib/domain/recommend";
import { formatLocalDate, minutes } from "@/lib/format";
import { useAppStore } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

/** Units list + start/continue button; statuses appear once saved progress is loaded. */
export function TopicUnits({ topic }: { topic: Topic }) {
  const snap = useAppStore();
  const state = snap?.state;
  const progress = state ? topicProgress(state, topic) : null;
  const next = state ? firstIncompleteUnit(state, topic) : topic.units[0];
  const started = (progress?.completedUnits ?? 0) > 0;
  const review = state?.revisions[topic.id];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-4">
        {next ? (
          <Link href={`/learn/${topic.id}/${next.id}`} className={buttonVariants({ size: "lg" })}>
            {started ? "Continue" : "Start topic"}: {next.title}
            <ArrowRight aria-hidden />
          </Link>
        ) : (
          <Link href={`/learn/${topic.id}/${topic.units[0].id}`} className={buttonVariants({ size: "lg", variant: "outline" })}>
            Read it again
          </Link>
        )}
        {progress && (
          <div className="min-w-40 flex-1 text-sm text-muted-foreground sm:max-w-64">
            <p className="mb-1">
              {progress.completedUnits} of {progress.totalUnits} units
              {progress.complete && progress.newUnits === 0 ? " · complete" : ""}
            </p>
            <ProgressBar value={progress.completedUnits} max={progress.totalUnits} label={`${topic.title} progress`} />
          </div>
        )}
      </div>
      {review && (
        <p className="text-sm text-muted-foreground">
          {review.status === "mastered"
            ? "Mastered: all reviews done."
            : `Next review: ${formatLocalDate(review.dueDate!)}.`}
        </p>
      )}

      <ol className="grid gap-2">
        {topic.units.map((u, i) => {
          const done = state ? isUnitComplete(state, topic.id, u.id) : false;
          const isNew = progress?.complete && !done;
          return (
            <li key={u.id}>
              <Link
                href={`/learn/${topic.id}/${u.id}`}
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  next?.id === u.id && "border-primary/50",
                )}
              >
                {done ? (
                  <CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-label="Completed" />
                ) : (
                  <Circle className="size-5 shrink-0 text-muted-foreground" aria-label="Not completed" />
                )}
                <span className="flex-1">
                  <span className="text-xs text-muted-foreground">Unit {i + 1}</span>
                  <span className="block font-medium">{u.title}</span>
                </span>
                {isNew && (
                  <span className="flex items-center gap-1 text-xs font-medium text-primary">
                    <Sparkles className="size-3.5" aria-hidden /> New
                  </span>
                )}
                <span className="text-xs text-muted-foreground">{minutes(u.estimatedMinutes)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
