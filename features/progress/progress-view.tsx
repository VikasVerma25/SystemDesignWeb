"use client";

import { Award, BookCheck, CalendarCheck, CheckCircle2, Lock, PenTool, RotateCcw, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ProgressBar } from "@/components/progress-bar";
import { catalog } from "@/content";
import { BADGES } from "@/lib/domain/badges";
import { accuracyByStage, recentActivity, type HistoryEvent } from "@/lib/domain/history";
import { getAttempts, rubricTotal } from "@/lib/domain/interview";
import { overallProgress, stageProgress } from "@/lib/domain/progress";
import { formatLocalDate } from "@/lib/format";
import { useAppStore } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

const card = "rounded-xl border bg-card p-5 sm:p-6";
const ICON: Record<HistoryEvent["kind"], typeof Award> = {
  unit: BookCheck,
  topic: CheckCircle2,
  review: RotateCcw,
  interview: PenTool,
  badge: Award,
};

export function ProgressView() {
  const snap = useAppStore();
  if (!snap) return <div className="h-72 animate-pulse rounded-xl bg-muted" aria-busy="true" />;
  const { state } = snap;
  const gamified = state.settings.gamification;
  const overall = overallProgress(state, catalog);
  const history = recentActivity(state, catalog, Object.fromEntries(BADGES.map((b) => [b.id, b.title])));
  const accuracy = accuracyByStage(state, catalog);
  const mastered = Object.values(state.revisions).filter((r) => r.status === "mastered").length;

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
      <section aria-label="Summary" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Topics complete" value={`${overall.completed} / ${overall.total}`} />
        <Stat label="Units complete" value={Object.keys(state.units).length} />
        <Stat label="Topics mastered" value={mastered} />
        {gamified ? <Stat label="Experience" value={`${state.xp.total} XP`} /> : <Stat label="Study days" value={state.studyDays.length} />}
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
                    <span className="text-muted-foreground">Stage {s.id}:</span> <span className="font-medium">{s.title}</span>
                    {p.complete && <CheckCircle2 className="ml-1 inline size-4 text-success" aria-label="complete" />}
                  </span>
                  <span className="text-muted-foreground">
                    {p.completed}/{p.total} topics
                    {acc && acc.answered > 0 && ` · ${Math.round((acc.correct / acc.answered) * 100)}% of activities eventually correct`}
                  </span>
                </div>
                <ProgressBar value={p.completed} max={p.total} label={`Stage ${s.id} progress`} stage={s.id} />
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">Accuracy counts an activity as correct if you got it right on any attempt; retries are encouraged.</p>
      </section>

      {gamified && (
        <section aria-labelledby="badges" className={card}>
          <h2 id="badges" className="mb-4 text-lg font-semibold">
            Badges
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {BADGES.map((b) => {
              const earned = state.badges[b.id];
              return (
                <li key={b.id} className={cn("flex gap-3 rounded-lg border p-3", !earned && "opacity-60")}>
                  {earned ? <Award className="size-6 shrink-0 text-warm" aria-hidden /> : <Lock className="size-6 shrink-0 text-muted-foreground" aria-hidden />}
                  <div className="text-sm">
                    <p className="font-medium">
                      {b.title}
                      <span className="sr-only">{earned ? " (earned)" : " (not earned yet)"}</span>
                    </p>
                    <p className="text-muted-foreground">{b.description}</p>
                    {earned && <p className="mt-1 text-xs text-muted-foreground">Earned {formatLocalDate(earned.earnedOn)}</p>}
                  </div>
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
            const submitted = getAttempts(state, p.id).filter((a) => a.submittedOn);
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-3">
                <span className="font-medium">{p.title}</span>
                {submitted.length ? (
                  <span className="text-muted-foreground" aria-label={`Scores: ${submitted.map((a) => rubricTotal(a)).join(", ")} out of 24`}>
                    Scores over time: {submitted.map((a) => rubricTotal(a)).join(" → ")} (of 24)
                  </span>
                ) : (
                  <span className="text-muted-foreground">Not attempted yet</span>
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
        <ol className="grid gap-2 text-sm">
          {history.map((e, i) => {
            const Icon = ICON[e.kind];
            return (
              <li key={i} className="flex items-start gap-3">
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="flex-1">{e.text}</span>
                <span className="text-xs whitespace-nowrap text-muted-foreground">{formatLocalDate(e.date, { year: false })}</span>
              </li>
            );
          })}
        </ol>
      </section>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarCheck className="size-3.5" aria-hidden /> Progress is stored in this browser only. Export a backup from Settings.
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-card px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}
