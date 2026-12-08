"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  PartyPopper,
  Timer,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { CelebrationBurst } from "@/components/celebration-burst";
import { catalog } from "@/content";
import type { Topic } from "@/content/schema";
import { completeUnit, setResume } from "@/lib/domain/actions";
import { activityKey } from "@/lib/domain/keys";
import { isUnitComplete } from "@/lib/domain/progress";
import { recommendedNext } from "@/lib/domain/recommend";
import { formatLocalDate } from "@/lib/format";
import { dispatch, useAppStore } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

/** Segmented unit progress for the lesson header. */
export function UnitProgress({
  topic,
  unitId,
}: {
  topic: Topic;
  unitId: string;
}) {
  const snap = useAppStore();
  return (
    <ol className="flex gap-1.5" aria-label="Units in this topic">
      {topic.units.map((u, i) => {
        const done = snap ? isUnitComplete(snap.state, topic.id, u.id) : false;
        const current = u.id === unitId;
        return (
          <li key={u.id} className="flex-1">
            <Link
              href={`/learn/${topic.id}/${u.id}`}
              aria-current={current ? "step" : undefined}
              aria-label={`Unit ${i + 1}: ${u.title}${done ? " (completed)" : ""}`}
              className={cn(
                "block h-2 rounded-full transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                done ? "bg-primary" : "bg-track",
                current &&
                  "ring-2 ring-primary/40 ring-offset-2 ring-offset-background",
              )}
            />
          </li>
        );
      })}
    </ol>
  );
}

/** Side-rail card: unit segments plus units and activities done in this topic. */
export function TopicProgressCard({
  topic,
  unitId,
}: {
  topic: Topic;
  unitId: string;
}) {
  const snap = useAppStore();
  const units = snap
    ? topic.units.filter((u) => isUnitComplete(snap.state, topic.id, u.id))
        .length
    : 0;
  const keys = topic.units.flatMap((u) =>
    u.activities.map((a) => activityKey(topic.id, u.id, a.id)),
  );
  const done = snap ? keys.filter((k) => k in snap.state.activities).length : 0;
  return (
    <section
      aria-labelledby="topic-progress"
      className="grid gap-3 rounded-xl border bg-card p-4"
    >
      <h2 id="topic-progress" className="text-sm font-semibold">
        Topic progress
      </h2>
      <UnitProgress topic={topic} unitId={unitId} />
      <p className="text-xs text-muted-foreground">
        {units} of {topic.units.length} units · {done} of {keys.length}{" "}
        activities
      </p>
    </section>
  );
}

/** Gentle focus countdown from the unit's estimate; restarts whenever the page mounts. */
export function FocusTimer({ minutes }: { minutes: number }) {
  const total = minutes * 60;
  const [left, setLeft] = useState(total);
  useEffect(() => {
    // Measure from a fixed start so background-tab throttling doesn't slow the clock.
    const start = Date.now();
    const id = setInterval(() => {
      const next = Math.max(0, total - Math.floor((Date.now() - start) / 1000));
      setLeft(next);
      if (next === 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [total]);
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  const elapsed = total > 0 ? ((total - left) / total) * 100 : 100;
  return (
    // Outer 2px layer is the border: a conic gradient that fills clockwise as time passes.
    <div
      className="rounded-xl p-0.5"
      style={{
        background: `conic-gradient(var(--warm) ${elapsed}%, var(--track) 0)`,
      }}
    >
      <section
        aria-labelledby="focus-timer"
        className="grid gap-2 rounded-[calc(var(--radius)*1.4-2px)] bg-warm-surface p-4"
      >
        <h2
          id="focus-timer"
          className="flex items-center gap-1.5 text-sm font-semibold text-warm-ink"
        >
          <Timer className="size-4" aria-hidden /> Focus timer
        </h2>
        <p
          role="timer"
          className="font-mono text-3xl font-bold text-warm-ink tabular-nums"
        >
          {mm}:{ss}
        </p>
        <p className="text-xs text-muted-foreground">
          {left > 0
            ? "A rough guide, not a deadline."
            : "Estimate reached. No rush; finish at your own pace."}
        </p>
      </section>
    </div>
  );
}

/** Remembers this unit as the "continue where you left off" target. */
export function ResumeTracker({
  topicId,
  unitId,
}: {
  topicId: string;
  unitId: string;
}) {
  useEffect(() => {
    dispatch((s) => setResume(s, { topicId, unitId }));
  }, [topicId, unitId]);
  return null;
}

export function CompleteUnitBar({
  topic,
  unitId,
}: {
  topic: Topic;
  unitId: string;
}) {
  const snap = useAppStore();
  const panelRef = useRef<HTMLDivElement>(null);
  const index = topic.units.findIndex((u) => u.id === unitId);
  const unit = topic.units[index];
  const nextUnit = topic.units[index + 1];
  const prevUnit = topic.units[index - 1];

  const state = snap?.state;
  const answered = state
    ? unit.activities.filter(
        (a) => activityKey(topic.id, unit.id, a.id) in state.activities,
      ).length
    : 0;
  const total = unit.activities.length;
  const done = state ? isUnitComplete(state, topic.id, unit.id) : false;
  const topicDone = state ? topic.id in state.topics : false;
  const review = state?.revisions[topic.id];
  const recommended =
    state && topicDone ? recommendedNext(state, catalog) : null;

  const onComplete = () => {
    dispatch((s, ctx) =>
      completeUnit(s, ctx, { topicId: topic.id, unitId: unit.id }),
    );
    // Move focus to the result so keyboard and screen-reader users hear what happened.
    requestAnimationFrame(() => panelRef.current?.focus());
  };

  return (
    <div className="mt-10 grid gap-4">
      <div
        ref={panelRef}
        tabIndex={-1}
        className="rounded-xl border bg-card p-5 outline-none sm:p-6"
        aria-live="polite"
      >
        {!state ? (
          <p className="text-sm text-muted-foreground">
            Loading your progress…
          </p>
        ) : done && topicDone ? (
          <TopicComplete
            topicTitle={topic.title}
            reviewDue={review?.dueDate ?? null}
            recommended={recommended}
            celebrate={state.settings.gamification}
          />
        ) : done ? (
          <p className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="sdp-pop size-5 text-success" aria-hidden />
            Unit complete{nextUnit ? `. Next up: ${nextUnit.title}.` : "."}
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm">
              {answered < total ? (
                <>
                  Answer every activity to finish this unit:{" "}
                  <span className="font-semibold">
                    {answered} of {total} answered
                  </span>
                  . Wrong answers are fine; you can retry.
                </>
              ) : (
                <span className="font-medium">
                  All activities answered. Nice work.
                </span>
              )}
            </p>
            <Button size="lg" disabled={answered < total} onClick={onComplete}>
              <CheckCircle2 aria-hidden />
              Complete unit
            </Button>
          </div>
        )}
      </div>

      <nav
        aria-label="Unit navigation"
        className="flex flex-wrap justify-between gap-2"
      >
        {prevUnit ? (
          <Link
            href={`/learn/${topic.id}/${prevUnit.id}`}
            className={buttonVariants({ variant: "ghost" })}
          >
            <ArrowLeft aria-hidden /> {prevUnit.title}
          </Link>
        ) : (
          <Link
            href={`/learn/${topic.id}`}
            className={buttonVariants({ variant: "ghost" })}
          >
            <ArrowLeft aria-hidden /> Topic overview
          </Link>
        )}
        {nextUnit && (
          <Link
            href={`/learn/${topic.id}/${nextUnit.id}`}
            className={buttonVariants({ variant: done ? "default" : "ghost" })}
          >
            {nextUnit.title} <ArrowRight aria-hidden />
          </Link>
        )}
      </nav>
    </div>
  );
}

function TopicComplete({
  topicTitle,
  reviewDue,
  recommended,
  celebrate,
}: {
  topicTitle: string;
  reviewDue: string | null;
  recommended: Topic | null;
  celebrate: boolean;
}) {
  return (
    <div className="grid gap-4">
      <p className="flex items-center gap-2 text-lg font-semibold">
        {celebrate ? (
          // One small, one-off celebration; CSS removes it under reduced motion.
          <span className="relative">
            <PartyPopper className="sdp-pop size-6 text-warm-ink" aria-hidden />
            <CelebrationBurst />
          </span>
        ) : (
          <CheckCircle2 className="size-6 text-success" aria-hidden />
        )}
        Topic complete: {topicTitle}
      </p>
      {reviewDue && (
        <p className="flex items-start gap-2 text-sm">
          <CalendarClock
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            aria-hidden
          />
          <span>
            First review scheduled for{" "}
            <strong data-testid="review-date">
              {formatLocalDate(reviewDue)}
            </strong>
            . Reviews show up on your dashboard when you open the app; there are
            no notifications.
          </span>
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {recommended ? (
          <Link href={`/learn/${recommended.id}`} className={buttonVariants()}>
            Recommended next: {recommended.title} <ArrowRight aria-hidden />
          </Link>
        ) : (
          <Link href="/roadmap" className={buttonVariants()}>
            Back to the roadmap
          </Link>
        )}
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Dashboard
        </Link>
      </div>
    </div>
  );
}
