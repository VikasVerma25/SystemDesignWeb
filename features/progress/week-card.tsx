"use client";

import Link from "next/link";
import { Award, Flame, Sparkles } from "lucide-react";
import { BADGES } from "@/lib/domain/badges";
import { addDays, startOfWeek, todayLocal } from "@/lib/domain/dates";
import type { AppState } from "@/lib/domain/state";
import { weeklyProgress } from "@/lib/domain/weekly-goal";
import { cn } from "@/lib/utils";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** Weekly goal + XP + latest badge. Hidden entirely when both goal and gamification are off. */
export function WeekCard({ state }: { state: AppState }) {
  const today = todayLocal();
  const week = weeklyProgress(state, today);
  const show = state.settings.gamification;
  if (!week.enabled && !show) return null;

  const monday = startOfWeek(today);
  const studied = new Set(state.studyDays);
  const earned = Object.entries(state.badges).sort((a, b) => b[1].earnedOn.localeCompare(a[1].earnedOn));
  const latest = earned[0] && BADGES.find((b) => b.id === earned[0][0]);

  return (
    <section aria-labelledby="week" className="grid gap-5 rounded-xl border bg-card p-5 sm:grid-cols-3 sm:p-6">
      <h2 id="week" className="sr-only">
        This week
      </h2>
      {week.enabled && (
        <div className="sm:col-span-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Flame className="size-4 text-orange-500" aria-hidden />
            Weekly goal: {week.days} of {week.goal} days
            {week.met && <span className="text-emerald-700 dark:text-emerald-400">· met!</span>}
          </p>
          <ol className="mt-3 flex gap-1.5" aria-label="Study days this week">
            {DAYS.map((d, i) => {
              const date = addDays(monday, i);
              const done = studied.has(date);
              return (
                <li
                  key={date}
                  aria-label={`${date}${done ? ": studied" : ""}`}
                  className={cn(
                    "grid size-8 place-items-center rounded-full border text-xs",
                    done && "border-primary bg-primary text-primary-foreground",
                    date === today && !done && "border-primary",
                    date > today && "opacity-50",
                  )}
                >
                  {d}
                </li>
              );
            })}
          </ol>
          <p className="mt-2 text-xs text-muted-foreground">Any lesson, activity, review or practice counts. Missed weeks don&apos;t count against you.</p>
        </div>
      )}
      {show && (
        <div className={cn("grid content-start gap-2 text-sm", !week.enabled && "sm:col-span-3")}>
          <p className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" aria-hidden />
            <span className="font-semibold">{state.xp.total} XP</span>
          </p>
          <p className="flex items-center gap-2">
            <Award className="size-4 text-amber-500" aria-hidden />
            {earned.length} of {BADGES.length} badges
          </p>
          {latest && <p className="text-xs text-muted-foreground">Latest: {latest.title}</p>}
          <Link href="/progress" className="text-xs font-medium text-primary underline-offset-4 hover:underline">
            View progress
          </Link>
        </div>
      )}
    </section>
  );
}
