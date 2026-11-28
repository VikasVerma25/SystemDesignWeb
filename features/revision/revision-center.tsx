"use client";

import Link from "next/link";
import { ArrowRight, Award, BellOff, CalendarClock, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { catalog } from "@/content";
import { recordReview } from "@/lib/domain/actions";
import { daysBetween, todayLocal } from "@/lib/domain/dates";
import { REVIEW_INTERVALS, type RevisionItem } from "@/lib/domain/revision";
import { revisionOverview, SESSION_SIZE } from "@/lib/domain/revision-session";
import { formatLocalDate } from "@/lib/format";
import { dispatch, useAppStore } from "@/lib/storage/store";

const title = (id: string) => catalog.topicsById.get(id)?.title ?? id;
const reviewLabel = (r: RevisionItem) => `Review ${r.step + 1} of ${REVIEW_INTERVALS.length}`;

export function RevisionCenter() {
  const snap = useAppStore();
  if (!snap) return <div className="h-48 animate-pulse rounded-xl bg-muted" aria-busy="true" />;

  const today = todayLocal();
  const { due, upcoming, mastered } = revisionOverview(snap.state, catalog, today);

  return (
    <div className="grid gap-10">
      <HowItWorks />

      {!due.length && !upcoming.length && !mastered.length ? (
        <EmptyState
          icon={RotateCcw}
          title="Nothing to review yet"
          description="When you complete a topic, its first review is scheduled 3 days later and appears here and on your dashboard."
          action={{ href: "/roadmap", label: "Find a topic" }}
        />
      ) : (
        <>
          <section aria-labelledby="due">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 id="due" className="text-lg font-semibold">
                Due now <span className="text-muted-foreground">({due.length})</span>
              </h2>
              {due.length > 0 && (
                <Link href="/revision/session" className={buttonVariants()}>
                  Start review{due.length > SESSION_SIZE ? ` (first ${SESSION_SIZE})` : ""} <ArrowRight aria-hidden />
                </Link>
              )}
            </div>
            {due.length ? (
              <ul className="grid gap-2">
                {due.map((r) => {
                  const late = daysBetween(r.dueDate!, today);
                  return (
                    <li key={r.topicId} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{title(r.topicId)}</p>
                        <p className="text-xs text-muted-foreground">
                          {reviewLabel(r)} · {late === 0 ? "due today" : `due ${formatLocalDate(r.dueDate!)} (${late} ${late === 1 ? "day" : "days"} ago)`}
                        </p>
                      </div>
                      <Link href={`/revision/session?topic=${r.topicId}`} className={buttonVariants({ size: "sm", variant: "outline" })}>
                        Review
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => dispatch((s, ctx) => recordReview(s, ctx, { topicId: r.topicId, outcome: "snooze" }))}
                      >
                        <BellOff aria-hidden /> Snooze to tomorrow
                      </Button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">You&apos;re all caught up.</p>
            )}
          </section>

          <section aria-labelledby="upcoming">
            <h2 id="upcoming" className="mb-3 text-lg font-semibold">
              Upcoming <span className="text-muted-foreground">({upcoming.length})</span>
            </h2>
            {upcoming.length ? (
              <ul className="grid gap-2">
                {upcoming.map((r) => (
                  <li key={r.topicId} className="flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3">
                    <CalendarClock className="size-4 text-muted-foreground" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{title(r.topicId)}</p>
                      <p className="text-xs text-muted-foreground">
                        {reviewLabel(r)} · {formatLocalDate(r.dueDate!)}
                      </p>
                    </div>
                    <Link href={`/revision/session?topic=${r.topicId}`} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                      Review early
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No reviews scheduled.</p>
            )}
          </section>

          <section aria-labelledby="mastered">
            <h2 id="mastered" className="mb-3 text-lg font-semibold">
              Mastered <span className="text-muted-foreground">({mastered.length})</span>
            </h2>
            {mastered.length ? (
              <ul className="flex flex-wrap gap-2">
                {mastered.map((r) => (
                  <li key={r.topicId} className="flex items-center gap-1.5 rounded-full border bg-emerald-600/5 px-3 py-1 text-sm">
                    <Award className="size-4 text-emerald-600" aria-hidden /> {title(r.topicId)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Topics appear here after all three reviews.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function HowItWorks() {
  return (
    <details className="rounded-xl border bg-card px-5 py-4 text-sm">
      <summary className="cursor-pointer font-medium">How reviews are scheduled</summary>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-6 text-muted-foreground">
        <li>Finishing a topic schedules its first review 3 days later.</li>
        <li>
          After each review you rate yourself. <strong className="text-foreground">I remembered</strong> schedules the next review 7
          days later, then 30 days after that. After the third review the topic is mastered.
        </li>
        <li>
          Each gap counts from the day you actually review, so reviewing late simply moves the rest of the schedule along.
        </li>
        <li>
          <strong className="text-foreground">Need another review</strong> and <strong className="text-foreground">Snooze</strong> bring the
          same review back tomorrow. Nothing is ever dropped.
        </li>
        <li>This app doesn&apos;t send notifications: due reviews appear here and on your dashboard when you open it.</li>
      </ul>
    </details>
  );
}
