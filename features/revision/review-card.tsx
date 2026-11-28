"use client";

import Link from "next/link";
import { ArrowRight, CalendarCheck, RotateCcw } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { catalog } from "@/content";
import { todayLocal } from "@/lib/domain/dates";
import { MINUTES_PER_REVIEW, revisionOverview, SESSION_SIZE } from "@/lib/domain/revision-session";
import type { AppState } from "@/lib/domain/state";
import { formatLocalDate } from "@/lib/format";

/** "Ready to review?" on the dashboard. Informative, never a blocking modal. */
export function ReviewCard({ state }: { state: AppState }) {
  const { due, upcoming } = revisionOverview(state, catalog, todayLocal());
  if (!due.length && !upcoming.length) return null;

  if (!due.length) {
    const next = upcoming[0];
    return (
      <section aria-labelledby="review-card" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-5 py-4 text-sm">
        <CalendarCheck className="size-5 text-emerald-600" aria-hidden />
        <p id="review-card" className="flex-1">
          <span className="font-medium">No reviews due.</span> Next: {catalog.topicsById.get(next.topicId)?.title} on{" "}
          {formatLocalDate(next.dueDate!)}.
        </p>
        <Link href="/revision" className="font-medium text-primary underline-offset-4 hover:underline">
          Revision center
        </Link>
      </section>
    );
  }

  const inSession = Math.min(due.length, SESSION_SIZE);
  const names = due.slice(0, 3).map((d) => catalog.topicsById.get(d.topicId)?.title);
  return (
    <section aria-labelledby="review-card" className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-5 sm:p-6">
      <p className="flex items-center gap-2 text-sm font-medium text-amber-700 dark:text-amber-400">
        <RotateCcw className="size-4" aria-hidden />
        Ready to review?
      </p>
      <h2 id="review-card" className="mt-2 text-xl font-semibold">
        {due.length} {due.length === 1 ? "topic is" : "topics are"} due for review
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {names.join(", ")}
        {due.length > 3 ? ` and ${due.length - 3} more` : ""} · about {inSession * MINUTES_PER_REVIEW} min
        {due.length > SESSION_SIZE ? ` for the first ${SESSION_SIZE}` : ""}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/revision/session" className={buttonVariants({ size: "lg" })}>
          Start review <ArrowRight aria-hidden />
        </Link>
        <Link href="/revision" className={buttonVariants({ size: "lg", variant: "ghost" })}>
          See all
        </Link>
      </div>
    </section>
  );
}
