"use client";

import Link from "next/link";
import { ArrowRight, Compass, Flame, Map as MapIcon, PlayCircle, Trophy } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/progress-bar";
import { ProgressRing } from "@/components/progress-ring";
import { catalog } from "@/content";
import { todayLocal } from "@/lib/domain/dates";
import { overallProgress, stageProgress, topicProgress } from "@/lib/domain/progress";
import { weekStreak } from "@/lib/domain/weekly-goal";
import { nextStep } from "@/lib/domain/recommend";
import { minutes } from "@/lib/format";
import { useAppStore } from "@/lib/storage/store";
import { ReviewCard } from "@/features/revision/review-card";
import { WeekCard } from "./week-card";

export function Dashboard() {
  const snap = useAppStore();
  if (!snap) return <DashboardSkeleton />;

  const { state } = snap;
  const step = nextStep(state, catalog);
  const overall = overallProgress(state, catalog);
  const isNew = Object.keys(state.activities).length === 0 && Object.keys(state.topics).length === 0;
  const streak = weekStreak(state, todayLocal());
  const gamified = state.settings.gamification && !isNew;
  const stepProgress = step ? topicProgress(state, step.topic) : null;
  const stagesWithTopics = catalog.stages.filter((s) => catalog.topics.some((t) => t.stage === s.id));

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{isNew ? "Welcome" : "Welcome back"}</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            {isNew
              ? "Learn system design in small steps, practise like a real interview, and review at the right time. Your progress stays in this browser."
              : "Pick up where you left off: one small step at a time."}
          </p>
        </div>
        {gamified && streak > 0 && (
          <p className="flex items-center gap-1.5 rounded-full bg-warm px-3 py-1.5 text-sm font-semibold text-warm-foreground shadow-(--shadow-xs)">
            <Flame className="size-4" aria-hidden /> {streak}-week streak
          </p>
        )}
      </div>

      <ReviewCard state={state} />

      <section aria-labelledby="next-step" className="rounded-xl border bg-card p-5 shadow-(--shadow-card) sm:p-6">
        {step ? (
          <>
            <p id="next-step" className="flex items-center gap-2 text-sm font-medium text-primary">
              {step.kind === "resume" ? <PlayCircle className="size-4" aria-hidden /> : <Compass className="size-4" aria-hidden />}
              {step.kind === "resume" ? "Continue where you left off" : isNew ? "Start here" : "Recommended next"}
            </p>
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="mt-2 text-xl font-semibold sm:text-2xl">{step.unit.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {step.topic.title} · about {minutes(step.unit.estimatedMinutes)}
                </p>
                <Link href={`/learn/${step.topic.id}/${step.unit.id}`} className={buttonVariants({ size: "lg", className: "mt-4" })}>
                  {step.kind === "resume" ? "Continue" : "Start"}
                  <ArrowRight aria-hidden />
                </Link>
              </div>
              {stepProgress && stepProgress.completedUnits > 0 && (
                <ProgressRing value={stepProgress.completedUnits} max={stepProgress.totalUnits} stage={step.topic.stage} label={`${step.topic.title} progress`} />
              )}
            </div>
          </>
        ) : (
          <>
            <p id="next-step" className="flex items-center gap-2 text-sm font-medium text-primary">
              <Trophy className="size-4" aria-hidden /> All available topics complete
            </p>
            <p className="mt-2 text-sm">More topics are on the way. Meanwhile, revisit topics or practise interview problems.</p>
            <Link href="/roadmap" className={buttonVariants({ variant: "outline", className: "mt-4" })}>
              <MapIcon aria-hidden /> Open the roadmap
            </Link>
          </>
        )}
      </section>

      <WeekCard state={state} />

      <section aria-labelledby="your-progress" className="rounded-xl border bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="your-progress" className="font-semibold">
            Your progress
          </h2>
          <Link href="/roadmap" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            Full roadmap
          </Link>
        </div>
        <p className="mb-2 text-sm text-muted-foreground">
          {overall.completed} of {overall.total} available topics complete ({overall.percent}%)
        </p>
        <ProgressBar value={overall.completed} max={overall.total} label="Overall progress" />
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {stagesWithTopics.map((s) => {
            const p = stageProgress(state, catalog, s.id);
            return (
              <li key={s.id} className="text-sm">
                <div className="mb-1 flex justify-between gap-2">
                  <span>
                    <span className="text-muted-foreground">Stage {s.id}:</span> {s.title}
                  </span>
                  <span className="text-muted-foreground">
                    {p.display.done}/{p.display.of}
                    {p.display.optional && " optional"}
                  </span>
                </div>
                <ProgressBar value={p.display.done} max={p.display.of} label={`Stage ${s.id} progress`} className="h-1.5" stage={s.id} />
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Welcome</h1>
      <div className="h-44 animate-pulse rounded-xl bg-muted" />
      <div className="h-40 animate-pulse rounded-xl bg-muted" />
      <span className="sr-only">Loading your progress…</span>
    </div>
  );
}
