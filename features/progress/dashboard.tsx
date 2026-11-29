"use client";

import Link from "next/link";
import { ArrowRight, Compass, Flame, Map as MapIcon, PlayCircle, Sparkles, Trophy } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ProgressBar } from "@/components/progress-bar";
import { ProgressRing } from "@/components/progress-ring";
import { catalog } from "@/content";
import { BADGES } from "@/lib/domain/badges";
import { todayLocal } from "@/lib/domain/dates";
import { recentActivity } from "@/lib/domain/history";
import { overallProgress, stageProgress, topicProgress } from "@/lib/domain/progress";
import { revisionOverview } from "@/lib/domain/revision-session";
import type { AppState } from "@/lib/domain/state";
import { weeklyProgress, weekStreak } from "@/lib/domain/weekly-goal";
import { nextStep } from "@/lib/domain/recommend";
import { dayLabel, formatLongDate, minutes } from "@/lib/format";
import { useAppStore } from "@/lib/storage/store";
import { cn } from "@/lib/utils";
import { ReviewCard } from "@/features/revision/review-card";
import { ICON } from "./progress-view";
import { CharacterCard } from "./character-card";
import { RewardsCard, WeekCard } from "./week-card";

export function Dashboard() {
  const snap = useAppStore();
  if (!snap) return <DashboardSkeleton />;

  const { state } = snap;
  const today = todayLocal();
  const step = nextStep(state, catalog);
  const overall = overallProgress(state, catalog);
  const isNew = Object.keys(state.activities).length === 0 && Object.keys(state.topics).length === 0;
  const streak = weekStreak(state, today);
  const gamified = state.settings.gamification;
  const stepProgress = step ? topicProgress(state, step.topic) : null;
  const stagesWithTopics = catalog.stages.filter((s) => catalog.topics.some((t) => t.stage === s.id));
  const history = recentActivity(state, catalog, Object.fromEntries(BADGES.map((b) => [b.id, b.title])), 4);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid max-w-2xl gap-2">
          <p className="text-xs font-semibold tracking-wider text-section-ink uppercase">{formatLongDate(today)}</p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{isNew ? "Welcome" : "Welcome back"}</h1>
          <p className="text-muted-foreground sm:text-lg">
            {isNew
              ? "Learn system design in small steps, practise like a real interview, and review at the right time. Your progress stays in this browser."
              : welcomeLine(state, today, !!step)}
          </p>
        </div>
        {gamified && (
          <div className="flex flex-wrap gap-2">
            {streak > 0 && (
              <p className="flex h-8 items-center gap-1.5 rounded-full bg-warm px-3 text-sm font-semibold text-warm-foreground shadow-(--shadow-xs)">
                <Flame className="size-4" aria-hidden /> {streak}-week streak
              </p>
            )}
            <p className="flex h-8 items-center gap-1.5 rounded-full bg-section-surface px-3 text-sm font-semibold text-section-ink">
              <Sparkles className="size-4" aria-hidden /> {state.xp.total} XP
            </p>
          </div>
        )}
      </div>

      <section
        aria-labelledby="next-step"
        data-stage={step?.topic.stage}
        className="flex flex-wrap items-center gap-6 rounded-xl border bg-card p-5 shadow-(--shadow-raised) sm:p-6"
      >
        {step && stepProgress ? (
          <>
            <div className="grid min-w-0 flex-[999_1_420px] gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <p id="next-step" className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                  {step.kind === "resume" ? <PlayCircle className="size-4" aria-hidden /> : <Compass className="size-4" aria-hidden />}
                  {step.kind === "resume" ? "Continue where you left off" : isNew ? "Start here" : "Recommended next"}
                </p>
                <span className="flex items-center gap-1.5 rounded-full bg-stage-surface px-2.5 py-0.5 text-xs font-medium text-stage-ink">
                  <span className="size-2 rounded-full bg-stage" aria-hidden />
                  Stage {step.topic.stage} · {catalog.stages.find((s) => s.id === step.topic.stage)?.title}
                </span>
              </div>
              <h2 className="text-xl font-semibold sm:text-2xl">{step.unit.title}</h2>
              <p className="text-sm text-muted-foreground">
                {step.topic.title} · Unit {step.topic.units.indexOf(step.unit) + 1} of {stepProgress.totalUnits} · about{" "}
                {minutes(step.unit.estimatedMinutes)}
              </p>
              <ProgressBar
                value={stepProgress.completedUnits}
                max={stepProgress.totalUnits}
                stage={step.topic.stage}
                label={`${step.topic.title}: units complete`}
                className="h-2.5"
              />
              <div className="mt-1 flex flex-wrap gap-2">
                <Link href={`/learn/${step.topic.id}/${step.unit.id}`} className={buttonVariants({ size: "lg" })}>
                  {step.kind === "resume" ? "Continue" : "Start"}
                  <ArrowRight aria-hidden />
                </Link>
                <Link href={`/learn/${step.topic.id}`} className={buttonVariants({ size: "lg", variant: "ghost" })}>
                  Topic overview
                </Link>
              </div>
            </div>
            <div className="hidden flex-[1_1_140px] justify-center sm:flex">
              <ProgressRing
                value={stepProgress.completedUnits}
                max={stepProgress.totalUnits}
                stage={step.topic.stage}
                size={120}
                label={`${step.topic.title} progress`}
              />
            </div>
          </>
        ) : (
          <div>
            <p id="next-step" className="flex items-center gap-2 text-sm font-medium text-primary">
              <Trophy className="size-4" aria-hidden /> All available topics complete
            </p>
            <p className="mt-2 text-sm">More topics are on the way. Meanwhile, revisit topics or practise interview problems.</p>
            <Link
              href="/roadmap"
              className={buttonVariants({
                variant: "outline",
                className: "mt-4",
              })}
            >
              <MapIcon aria-hidden /> Open the roadmap
            </Link>
          </div>
        )}
      </section>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-4 empty:hidden">
        {gamified && <CharacterCard state={state} />}
        <ReviewCard state={state} />
        <WeekCard state={state} />
        {gamified && <RewardsCard state={state} />}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="your-progress" className="grid content-start gap-4 rounded-xl border bg-card p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="your-progress" className="font-semibold">
              Your progress
            </h2>
            <Link href="/roadmap" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              Full roadmap
            </Link>
          </div>
          <p className="flex items-baseline gap-2">
            <span className="font-heading text-2xl font-bold">
              {overall.completed} of {overall.total}
            </span>
            <span className="text-sm text-muted-foreground">available topics complete ({overall.percent}%)</span>
          </p>
          <div
            role="progressbar"
            aria-label="Overall progress"
            aria-valuemin={0}
            aria-valuemax={overall.total}
            aria-valuenow={overall.completed}
            aria-valuetext={`${overall.completed} of ${overall.total}, by stage`}
            className="flex h-3 gap-0.5 overflow-hidden rounded-full"
          >
            {stagesWithTopics.map((s) => {
              const p = stageProgress(state, catalog, s.id).display;
              const pct = p.of ? Math.round((p.done / p.of) * 100) : 0;
              return (
                <span
                  key={s.id}
                  data-stage={s.id}
                  style={{
                    flex: p.of,
                    background: `linear-gradient(90deg, var(--stage) ${pct}%, var(--stage-surface) ${pct}%)`,
                  }}
                />
              );
            })}
          </div>
          <ul className="mt-1 grid gap-x-7 gap-y-4 sm:grid-cols-2">
            {stagesWithTopics.map((s) => {
              const p = stageProgress(state, catalog, s.id);
              return (
                <li key={s.id} data-stage={s.id} className="flex flex-col justify-end gap-1.5 text-sm">
                  <div className="flex items-end justify-between gap-2">
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="size-2 shrink-0 self-center rounded-full bg-stage" aria-hidden />
                      <span>
                        <span className="text-muted-foreground">Stage {s.id}:</span> <span className="font-medium">{s.title}</span>
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold whitespace-nowrap tabular-nums">
                      {p.display.done}/{p.display.of}
                      {p.display.optional && <span className="font-normal text-muted-foreground"> optional</span>}
                    </span>
                  </div>
                  <ProgressBar value={p.display.done} max={p.display.of} label={`Stage ${s.id} progress`} className="h-1.5" stage={s.id} />
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="recent" className="grid content-start gap-3.5 rounded-xl border bg-card p-5">
          <h2 id="recent" className="font-semibold">
            Recent activity
          </h2>
          {history.length === 0 && (
            <p className="text-sm text-muted-foreground">Nothing yet. Lessons you finish, reviews and badges will show up here.</p>
          )}
          <ol className="grid gap-3.5 text-sm empty:hidden">
            {history.map((e, i) => {
              const { icon: Icon, tone } = ICON[e.kind];
              return (
                <li key={i} className="flex items-center gap-3">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", tone)} aria-hidden>
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{e.text}</span>
                    <span className="text-xs text-muted-foreground">{dayLabel(e.date, today)}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <Link href="/progress" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            All activity
          </Link>
        </section>
      </div>
    </div>
  );
}

/** One line built from real progress: the weekly goal, then the next thing to do. */
function welcomeLine(state: AppState, today: string, hasStep: boolean) {
  const week = weeklyProgress(state, today);
  const due = revisionOverview(state, catalog, today).due.length;
  const goal = !week.enabled ? "" : week.met ? "Weekly goal met. " : week.goal - week.days === 1 ? "One more study day hits your weekly goal. " : "";
  const reviews = due ? `${due} due ${due === 1 ? "review" : "reviews"}` : "";
  const next = hasStep
    ? `Pick up where you left off${reviews ? `, or clear your ${reviews}` : ""}.`
    : reviews
      ? `Clear your ${reviews}.`
      : "One small step at a time.";
  return goal + next;
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Welcome</h1>
      <div className="h-52 animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-44 animate-pulse rounded-xl bg-muted" />
        <div className="h-44 animate-pulse rounded-xl bg-muted" />
        <div className="h-44 animate-pulse rounded-xl bg-muted" />
      </div>
      <span className="sr-only">Loading your progress…</span>
    </div>
  );
}
