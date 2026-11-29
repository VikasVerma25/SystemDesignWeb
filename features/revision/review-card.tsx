"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, Clock, Layers } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { catalog } from "@/content";
import { todayLocal } from "@/lib/domain/dates";
import { REVIEW_INTERVALS } from "@/lib/domain/revision";
import { MINUTES_PER_REVIEW, revisionOverview, SESSION_SIZE } from "@/lib/domain/revision-session";
import type { AppState } from "@/lib/domain/state";
import { formatLocalDate } from "@/lib/format";

/** "Due reviews" on the dashboard. Informative, never a blocking modal. */
export function ReviewCard({ state }: { state: AppState }) {
  const today = todayLocal();
  const { due, upcoming } = revisionOverview(state, catalog, today);
  const header = (overdue: number) => (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-lg bg-section-surface text-section-ink" aria-hidden>
          <Layers className="size-4" />
        </span>
        <h2 id="review-card" className="font-semibold">
          Due reviews
        </h2>
      </span>
      {overdue > 0 && (
        <span className="flex items-center gap-1 rounded-full border border-destructive-border bg-destructive-surface px-2.5 py-0.5 text-xs font-medium text-destructive-ink">
          <AlertTriangle className="size-3.5" aria-hidden /> {overdue} overdue
        </span>
      )}
    </div>
  );

  if (!due.length) {
    const next = upcoming[0];
    return (
      <section aria-labelledby="review-card" data-section="revision" className="flex flex-col gap-3 rounded-xl border bg-card p-5">
        {header(0)}
        {next ? (
          <p className="text-sm">
            <span className="font-medium">No reviews due.</span> Next: {catalog.topicsById.get(next.topicId)?.title} on{" "}
            {formatLocalDate(next.dueDate!)}.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">No reviews yet.</span> Finish a topic and its first review is scheduled{" "}
            {REVIEW_INTERVALS[0]} days later, so you remember it.
          </p>
        )}
        <Link href="/revision" className="mt-auto text-sm font-medium text-section-ink underline-offset-4 hover:underline">
          Revision center
        </Link>
      </section>
    );
  }

  const inSession = Math.min(due.length, SESSION_SIZE);
  const overdue = due.filter((d) => d.dueDate! < today).length;
  const names = due.slice(0, 3).map((d) => catalog.topicsById.get(d.topicId)?.title);
  return (
    <section aria-labelledby="review-card" data-section="revision" className="flex flex-col gap-3.5 rounded-xl border bg-card p-5">
      {header(overdue)}
      <p className="flex items-baseline gap-2">
        <span className="font-heading text-4xl font-bold">{due.length}</span>
        <span className="text-sm text-muted-foreground">
          {due.length === 1 ? "topic" : "topics"} due for review · about {inSession * MINUTES_PER_REVIEW} min
          {due.length > SESSION_SIZE ? ` for the first ${SESSION_SIZE}` : ""}
        </span>
      </p>
      <ul className="flex flex-wrap gap-1.5 text-xs" aria-label="Due topics">
        {due.length - overdue > 0 && (
          <li className="flex items-center gap-1 rounded-full border border-info-border bg-info-surface px-2.5 py-0.5 font-medium text-info-ink">
            <Clock className="size-3.5" aria-hidden /> {due.length - overdue} due today
          </li>
        )}
        {names.map((n) => (
          <li key={n} className="rounded-full bg-muted px-2.5 py-0.5 text-muted-foreground">
            {n}
          </li>
        ))}
        {due.length > 3 && <li className="px-1 py-0.5 text-muted-foreground">+{due.length - 3} more</li>}
      </ul>
      <div className="mt-auto flex flex-wrap gap-2">
        <Link href="/revision/session" className={buttonVariants({ className: "bg-section text-section-foreground hover:bg-section/90" })}>
          Start review <ArrowRight aria-hidden />
        </Link>
        <Link href="/revision" className={buttonVariants({ variant: "ghost" })}>
          See all
        </Link>
      </div>
    </section>
  );
}
