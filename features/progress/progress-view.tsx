"use client";

import {
  Award,
  BookCheck,
  CalendarCheck,
  CheckCircle2,
  Gauge,
  Layers,
  Lock,
  PenTool,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ProgressBar } from "@/components/progress-bar";
import { catalog } from "@/content";
import { BADGES } from "@/lib/domain/badges";
import {
  accuracyByStage,
  recentActivity,
  weekRecap,
  type HistoryEvent,
} from "@/lib/domain/history";
import { todayLocal } from "@/lib/domain/dates";
import { weeklyProgress, weekStreak } from "@/lib/domain/weekly-goal";
import { getAttempts, rubricTotal, skillAreas } from "@/lib/domain/interview";
import { RUBRIC } from "@/features/practice/rubric";
import { overallProgress, stageProgress } from "@/lib/domain/progress";
import { formatLocalDate } from "@/lib/format";
import { useAppStore } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

const card = "rounded-xl border bg-card p-5 shadow-(--shadow-card) sm:p-6";
const LEVELS = ["Emerging", "Developing", "Solid", "Strong"];
export const ICON: Record<
  HistoryEvent["kind"],
  { icon: typeof Award; tone: string }
> = {
  unit: { icon: BookCheck, tone: "bg-info-surface text-info-ink" },
  topic: { icon: CheckCircle2, tone: "bg-success-surface text-success-ink" },
  review: { icon: RotateCcw, tone: "bg-stage-6-surface text-stage-6-ink" },
  interview: { icon: PenTool, tone: "bg-stage-4-surface text-stage-4-ink" },
  badge: { icon: Award, tone: "bg-warm-surface text-warm-ink" },
};

export function ProgressView() {
  const snap = useAppStore();
  if (!snap)
    return (
      <div
        className="h-72 animate-pulse rounded-xl bg-muted"
        aria-busy="true"
      />
    );
  const { state } = snap;
  const gamified = state.settings.gamification;
  const overall = overallProgress(state, catalog);
  const history = recentActivity(
    state,
    catalog,
    Object.fromEntries(BADGES.map((b) => [b.id, b.title])),
  );
  const accuracy = accuracyByStage(state, catalog);
  const mastered = Object.values(state.revisions).filter(
    (r) => r.status === "mastered",
  ).length;
  const skills = skillAreas(state);
  const rated = skills.some((a) => a.score !== null);
  const today = todayLocal();
  const week = weekRecap(state, today);
  const goal = weeklyProgress(state, today);
  const streak = weekStreak(state, today);
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const done = [
    week.topics && plural(week.topics, "topic"),
    week.units && plural(week.units, "unit"),
    week.reviews && plural(week.reviews, "review"),
  ].filter(Boolean);
  const recap = [
    done.length ? `${done.join(", ")} done` : "Nothing finished yet",
    goal.enabled && `weekly goal ${goal.days} of ${goal.goal} days`,
    streak > 1 && `${streak} weeks in a row`,
  ].filter(Boolean);

  if (!history.length && !Object.keys(state.activities).length)
    return (
      <EmptyState
        icon={Sparkles}
        title="No progress yet"
        description="Complete your first lesson to start tracking progress. Everything you do shows up here."
        action={{ href: "/roadmap", label: "Start learning" }}
      />
    );

  return (
    <div className="grid gap-6">
      <p className="text-muted-foreground" data-testid="week-recap">
        <span className="font-semibold text-section-ink">This week:</span>{" "}
        {recap.join(" · ")}.
      </p>
      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <Stat
          icon={Layers}
          label="Topics complete"
          value={`${overall.completed} / ${overall.total}`}
          delta={week.topics}
        />
        <Stat
          icon={BookCheck}
          label="Units complete"
          value={Object.keys(state.units).length}
          delta={week.units}
        />
        <Stat icon={Trophy} label="Topics mastered" value={mastered} />
        {gamified ? (
          <Stat
            icon={Sparkles}
            label="Experience"
            value={`${state.xp.total} XP`}
            accent
          />
        ) : (
          <Stat
            icon={CalendarCheck}
            label="Study days"
            value={state.studyDays.length}
          />
        )}
      </section>

      <section aria-labelledby="skills" className={card}>
        <h2 id="skills" className="mb-4 text-lg font-semibold">
          Stages and skill areas
        </h2>
        <ul className="grid gap-4">
          {catalog.stages.map((s) => {
            const p = stageProgress(state, catalog, s.id);
            const acc = accuracy.get(s.id);
            if (p.total === 0 && p.optionalTotal === 0) return null;
            return (
              <li key={s.id} className="grid gap-1 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <span>
                    <span className="text-muted-foreground">Stage {s.id}:</span>{" "}
                    <span className="font-medium">{s.title}</span>
                    {p.complete && (
                      <CheckCircle2
                        className="ml-1 inline size-4 text-success"
                        aria-label="complete"
                      />
                    )}
                  </span>
                  <span className="text-muted-foreground">
                    {p.display.done}/{p.display.of}{" "}
                    {p.display.optional ? "optional topics" : "topics"}
                    {acc &&
                      acc.answered > 0 &&
                      ` · ${Math.round((acc.correct / acc.answered) * 100)}% of activities eventually correct`}
                  </span>
                </div>
                <ProgressBar
                  value={p.display.done}
                  max={p.display.of}
                  label={`Stage ${s.id} progress`}
                  stage={s.id}
                />
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          Accuracy counts an activity as correct if you got it right on any
          attempt; retries are encouraged.
        </p>
      </section>

      <section aria-labelledby="practice-skills" className={card}>
        <h2
          id="practice-skills"
          className="mb-1 flex items-center gap-2 text-lg font-semibold"
        >
          <Gauge className="size-5 text-section-ink" aria-hidden /> Skill areas
          from practice
        </h2>
        {rated ? (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              Your latest self-assessment on each interview problem, averaged.
            </p>
            <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {skills.map((a) => {
                const level = a.score === null ? 0 : Math.round(a.score);
                return (
                  <li key={a.dimension} className="grid gap-1.5 text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="font-medium">
                        {RUBRIC[a.dimension].title}
                      </span>
                      <span className="text-muted-foreground">
                        {a.score === null
                          ? "Not rated"
                          : `${LEVELS[level - 1]} · ${a.score.toFixed(1)} of 4`}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1" aria-hidden>
                      {LEVELS.map((l, i) => (
                        <span
                          key={l}
                          className={cn(
                            "h-2 rounded-full",
                            i < level ? "bg-primary" : "bg-muted",
                          )}
                        />
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Finish an interview practice and rate yourself to see your strengths
            here.
          </p>
        )}
      </section>

      {gamified && (
        <section aria-labelledby="badges" className={card}>
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <h2 id="badges" className="text-lg font-semibold">
              Badges
            </h2>
            <span className="text-sm text-muted-foreground">
              {Object.keys(state.badges).length} of {BADGES.length}
            </span>
          </div>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {BADGES.map((b) => {
              const earned = state.badges[b.id];
              const progress =
                !earned && b.progress ? b.progress(state, catalog) : null;
              return (
                <li
                  key={b.id}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-xl border p-4 text-center text-sm",
                    earned ? "border-warm/50 bg-warm-surface" : "border-dashed",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-12 place-items-center rounded-full",
                      earned
                        ? "bg-warm text-warm-foreground shadow-(--shadow-card)"
                        : "border border-dashed text-muted-foreground",
                    )}
                    aria-hidden
                  >
                    {earned ? (
                      <Award className="size-6" />
                    ) : (
                      <Lock className="size-5" />
                    )}
                  </span>
                  <p className="font-semibold">
                    {b.title}
                    <span className="sr-only">
                      {earned ? " (earned)" : " (not earned yet)"}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {b.description}
                  </p>
                  {earned ? (
                    <p className="mt-auto rounded-full border border-success-border bg-success-surface px-2 py-0.5 text-xs font-medium text-success-ink">
                      Earned {formatLocalDate(earned.earnedOn, { year: false })}
                    </p>
                  ) : progress ? (
                    <p className="mt-auto rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      {progress.label}: {progress.value} of {progress.max}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="interviews" className={card}>
        <h2 id="interviews" className="mb-4 text-lg font-semibold">
          Interview practice
        </h2>
        <ul className="grid gap-3 text-sm">
          {catalog.problems.map((p) => {
            const submitted = getAttempts(state, p.id).filter(
              (a) => a.submittedOn,
            );
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-3">
                <span className="font-medium">{p.title}</span>
                {submitted.length ? (
                  <span
                    className="text-muted-foreground"
                    aria-label={`Scores: ${submitted.map((a) => rubricTotal(a)).join(", ")} out of 24`}
                  >
                    Scores over time:{" "}
                    {submitted.map((a) => rubricTotal(a)).join(" → ")} (of 24)
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    Not attempted yet
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="history" className={card}>
        <h2 id="history" className="mb-4 text-lg font-semibold">
          Recent activity
        </h2>
        <ol className="relative grid gap-4 text-sm before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-border">
          {history.map((e, i) => {
            const { icon: Icon, tone } = ICON[e.kind];
            return (
              <li key={i} className="relative flex items-center gap-3">
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full ring-4 ring-card",
                    tone,
                  )}
                  aria-hidden
                >
                  <Icon className="size-4" />
                </span>
                <span className="flex-1 font-medium">{e.text}</span>
                <span className="text-xs whitespace-nowrap text-muted-foreground">
                  {formatLocalDate(e.date, { year: false })}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarCheck className="size-3.5" aria-hidden /> Progress is stored in
        this browser only. Export a backup from Settings.
      </p>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  accent,
  delta,
}: {
  icon: typeof Award;
  label: string;
  value: React.ReactNode;
  accent?: boolean;
  /** Finished this week; hidden when zero. */
  delta?: number;
}) {
  return (
    <div className="rounded-xl border bg-card px-4 py-3 shadow-(--shadow-card)">
      <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        <Icon className="size-3.5" aria-hidden /> {label}
      </p>
      <p
        className={cn(
          "mt-1 font-heading text-2xl font-bold",
          accent && "text-warm-ink",
        )}
      >
        {value}
      </p>
      {!!delta && (
        <p className="text-xs font-medium text-success-ink">
          <span aria-hidden>▲ </span>
          {delta} this week
        </p>
      )}
    </div>
  );
}
