"use client";

import Link from "next/link";
import { Award, Check, Flame, Sparkles, Trophy } from "lucide-react";
import { BADGES } from "@/lib/domain/badges";
import { addDays, startOfWeek, todayLocal } from "@/lib/domain/dates";
import type { AppState } from "@/lib/domain/state";
import { weeklyProgress } from "@/lib/domain/weekly-goal";
import { formatLongDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

const card = "flex flex-col gap-3.5 rounded-xl border bg-card p-5";
const iconTile = "grid size-9 place-items-center rounded-lg";

/** Weekly goal with one circle per day. Hidden when the goal is off. */
export function WeekCard({ state }: { state: AppState }) {
  const today = todayLocal();
  const week = weeklyProgress(state, today);
  if (!week.enabled) return null;

  const monday = startOfWeek(today);
  const studied = new Set(state.studyDays);

  return (
    <section aria-labelledby="week" className={card}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5">
          <span className={cn(iconTile, "bg-warm-surface text-warm-ink")} aria-hidden>
            <Flame className="size-4" />
          </span>
          <h2 id="week" className="font-semibold">
            Weekly goal
          </h2>
        </span>
        <p className="text-sm font-semibold tabular-nums">
          {week.days} of {week.goal} days{week.met && <span className="text-success-ink"> · met!</span>}
        </p>
      </div>
      <ol className="flex justify-between gap-1" aria-label="Study days this week">
        {DAYS.map((d, i) => {
          const date = addDays(monday, i);
          const done = studied.has(date);
          const isToday = date === today;
          return (
            <li
              key={date}
              aria-label={`${formatLongDate(date)}${isToday ? " (today)" : ""}${done ? ": studied" : ""}`}
              className="flex flex-col items-center gap-1"
            >
              <span
                className={cn(
                  "grid size-9 place-items-center rounded-full border bg-track/60",
                  done && "border-warm bg-warm text-warm-foreground",
                  isToday && !done && "border-2 border-dashed border-warm-ink bg-transparent",
                  date > today && "opacity-60",
                )}
                aria-hidden
              >
                {done && <Check className="size-4" strokeWidth={3} />}
              </span>
              <span className={cn("text-xs", isToday ? "font-bold text-warm-ink" : "text-muted-foreground")} aria-hidden>
                {d}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-muted-foreground">Any lesson, activity, review or practice counts. Missed weeks don&apos;t count against you.</p>
    </section>
  );
}

/** XP and badges. Only shown when gamification is on. */
export function RewardsCard({ state }: { state: AppState }) {
  const earned = Object.keys(state.badges).length;
  const next = BADGES.find((b) => !(b.id in state.badges));
  return (
    <section aria-labelledby="rewards" className={card}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2.5">
          <span className={cn(iconTile, "bg-section-surface text-section-ink")} aria-hidden>
            <Trophy className="size-4" />
          </span>
          <h2 id="rewards" className="font-semibold">
            Rewards
          </h2>
        </span>
        <Link href="/progress" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          View progress
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-lg border px-3.5 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <Sparkles className="size-3.5" aria-hidden /> XP
          </p>
          <p className="mt-1 font-heading text-2xl font-bold">{state.xp.total}</p>
        </div>
        <div className="rounded-lg border px-3.5 py-3">
          <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <Award className="size-3.5" aria-hidden /> Badges
          </p>
          <p className="mt-1 font-heading text-2xl font-bold">
            {earned}
            <span className="text-base text-muted-foreground">/{BADGES.length}</span>
          </p>
          <p className="truncate text-xs text-muted-foreground">{next ? `Next: ${next.title}` : "All earned"}</p>
        </div>
      </div>
    </section>
  );
}
