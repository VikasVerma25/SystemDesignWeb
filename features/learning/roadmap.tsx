"use client";

import Link from "next/link";
import { Check, Info } from "lucide-react";
import { ProgressBar } from "@/components/progress-bar";
import { catalog } from "@/content";
import type { Topic } from "@/content/schema";
import {
  stageProgress,
  topicProgress,
  topicStatus,
} from "@/lib/domain/progress";
import {
  missingPrerequisites,
  nextStep,
  recommendedNext,
} from "@/lib/domain/recommend";
import { useAppStore } from "@/lib/storage/store";
import { minutes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StatusBadge, TopicMeta } from "./topic-badges";

export function Roadmap() {
  const snap = useAppStore();
  const state = snap?.state;
  const recommended = state ? recommendedNext(state, catalog) : null;
  const here = state ? nextStep(state, catalog)?.topic.stage : undefined;

  return (
    <>
      <nav
        aria-label="Stages"
        className="-mx-4 mb-10 overflow-x-auto px-4 pb-1"
      >
        <ol className="flex min-w-max gap-2 lg:grid lg:min-w-0 lg:grid-cols-7">
          {catalog.stages.map((stage) => {
            const p = state ? stageProgress(state, catalog, stage.id) : null;
            return (
              <li key={stage.id} data-stage={stage.id}>
                <a
                  href={`#stage-${stage.id}`}
                  aria-current={here === stage.id ? "step" : undefined}
                  className={cn(
                    "flex h-full w-40 flex-col gap-1 rounded-xl border bg-card px-3 py-2.5 text-sm hover:border-stage/60 lg:w-auto",
                    here === stage.id && "border-stage ring-1 ring-stage/40",
                  )}
                >
                  <span className="flex items-center gap-2 text-xs text-stage-ink">
                    <span
                      className="grid size-5 place-items-center rounded-full bg-stage text-[11px] font-bold text-white dark:text-background"
                      aria-hidden
                    >
                      {p?.complete ? (
                        <Check className="size-3" strokeWidth={3} />
                      ) : (
                        stage.id
                      )}
                    </span>
                    Stage {stage.id}
                  </span>
                  <span className="leading-snug font-medium">
                    {stage.title}
                  </span>
                  {here === stage.id && (
                    <span className="self-start rounded-full bg-stage-surface px-2 py-0.5 text-xs font-semibold text-stage-ink">
                      You are here
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
      <ol className="grid gap-10">
        {catalog.stages.map((stage) => {
          const topics = catalog.topics.filter((t) => t.stage === stage.id);
          const progress = state
            ? stageProgress(state, catalog, stage.id)
            : null;
          return (
            <li
              key={stage.id}
              aria-labelledby={`stage-${stage.id}`}
              data-stage={stage.id}
            >
              <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                <div className="flex items-start gap-4">
                  <span
                    aria-hidden
                    className="grid size-12 shrink-0 place-items-center rounded-xl bg-stage font-heading text-xl font-bold text-white dark:text-background shadow-(--shadow-card)"
                  >
                    {stage.id}
                  </span>
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-stage-ink uppercase">
                      Stage {stage.id}
                    </p>
                    <h2
                      id={`stage-${stage.id}`}
                      className="scroll-mt-20 text-xl font-semibold tracking-tight"
                    >
                      {stage.title}
                    </h2>
                    <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                      {stage.description}
                    </p>
                  </div>
                </div>
                {progress && progress.display.of > 0 && (
                  <div className="w-full max-w-48 text-right text-xs text-muted-foreground sm:w-48">
                    <p className="mb-1">
                      {progress.display.done} of {progress.display.of}{" "}
                      {progress.display.optional ? "optional " : ""}done
                    </p>
                    <ProgressBar
                      value={progress.display.done}
                      max={progress.display.of}
                      label={`Stage ${stage.id} progress`}
                      stage={stage.id}
                    />
                  </div>
                )}
              </div>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {topics.map((t) => (
                  <TopicCard
                    key={t.id}
                    topic={t}
                    recommended={recommended?.id === t.id}
                  />
                ))}
                {stage.planned.map((title) => (
                  <li
                    key={title}
                    className="flex min-h-24 flex-col justify-between rounded-xl border border-dashed px-4 py-3 text-muted-foreground"
                  >
                    <span className="text-sm font-medium">{title}</span>
                    <span className="text-xs">Coming soon</span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function TopicCard({
  topic,
  recommended,
}: {
  topic: Topic;
  recommended: boolean;
}) {
  const snap = useAppStore();
  const state = snap?.state;
  const status = state ? topicStatus(state, topic) : "not-started";
  const progress = state ? topicProgress(state, topic) : null;
  const missing = state ? missingPrerequisites(state, topic) : [];
  const remaining =
    progress && status === "in-progress"
      ? `${minutes(progress.remainingMinutes)} left`
      : minutes(topic.units.reduce((s, u) => s + u.estimatedMinutes, 0));

  return (
    <li
      className={cn(
        "group relative flex flex-col gap-2 rounded-xl border bg-card px-4 py-3 shadow-(--shadow-card) transition-[border-color,box-shadow] hover:border-stage/60 hover:shadow-(--shadow-raised) has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring/50",
        recommended && "border-primary/60 ring-1 ring-primary/30",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-medium">
          <Link
            href={`/learn/${topic.id}`}
            className="outline-none after:absolute after:inset-0"
          >
            {topic.title}
          </Link>
        </h3>
        <StatusBadge status={status} recommended={recommended} />
      </div>
      <p className="text-sm text-muted-foreground">{topic.summary}</p>
      <div className="mt-auto grid gap-2 pt-1">
        <TopicMeta topic={topic} minutesLabel={remaining} />
        {progress && status === "in-progress" && (
          <ProgressBar
            value={progress.completedUnits}
            max={progress.totalUnits}
            label={`${topic.title} progress`}
            className="h-1.5"
          />
        )}
        {status !== "complete" && missing.length > 0 && (
          <p className="flex items-center gap-1.5 text-xs text-warning-ink">
            <Info className="size-3.5" aria-hidden />
            Prerequisite not done:{" "}
            {missing
              .map((id) => catalog.topicsById.get(id)?.title ?? id)
              .join(", ")}
          </p>
        )}
      </div>
    </li>
  );
}
