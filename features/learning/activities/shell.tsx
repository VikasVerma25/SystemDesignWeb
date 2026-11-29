"use client";

import { CheckCircle2, CircleDot, Lightbulb } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Activity } from "@/content/schema";
import { recordActivityAttempt } from "@/lib/domain/actions";
import { activityKey } from "@/lib/domain/keys";
import { dispatch, useAppStore } from "@/lib/storage/store";
import { cn } from "@/lib/utils";

export type ActivityRef = { topicId: string; unitId: string; activityId: string };

export function useActivityRecord({ topicId, unitId, activityId }: ActivityRef) {
  const snap = useAppStore();
  const key = activityKey(topicId, unitId, activityId);
  const record = snap?.state.activities[key];
  // XP already paid for this activity (shown only with gamification on).
  const xp = snap?.state.settings.gamification ? snap.state.xp.awarded[`activity:${key}`] : undefined;
  const submit = (correct: boolean | null) =>
    dispatch((s, ctx) => recordActivityAttempt(s, ctx, { topicId, unitId, activityId, correct }));
  return { record, xp, submit, hydrated: snap !== null };
}

const TYPE_LABEL: Record<Activity["type"], string> = {
  mcq: "Quick check",
  "spot-the-flaw": "Spot the flaw",
  "multi-select": "Select all that apply",
  "predict-reveal": "Predict",
  match: "Match",
  "order-steps": "Put in order",
  estimate: "Estimate",
  simulation: "Try it",
  "short-answer": "Explain",
};

export function ActivityShell({
  activity,
  target,
  children,
}: {
  activity: Activity;
  target: ActivityRef;
  children: React.ReactNode;
}) {
  const { record, xp, hydrated } = useActivityRecord(target);
  // 0 = nothing shown, 1 = hint 1, 2 = hint 2, 3 = solution
  const [level, setLevel] = useState(0);
  const solved = Boolean(record?.firstCorrectOn) || record?.firstCorrectOn === null;

  return (
    <section
      aria-labelledby={`${activity.id}-title`}
      data-activity-type={activity.type}
      data-activity-id={activity.id}
      className="my-8 rounded-xl border bg-card p-5 shadow-xs sm:p-6"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-primary uppercase">
        <CircleDot className="size-3.5" aria-hidden />
        {TYPE_LABEL[activity.type]}
        {record && (
          <span className="ml-auto flex items-center gap-1 text-muted-foreground normal-case">
            {solved && <CheckCircle2 className="size-3.5 text-success" aria-hidden />}
            <span>
              {solved ? "Done" : "Answered"} · {record.attempts} {record.attempts === 1 ? "attempt" : "attempts"}
            </span>
            {xp !== undefined && (
              <span className="sdp-pop ml-1 rounded-full bg-warm px-2 py-0.5 font-semibold text-warm-foreground">+{xp} XP</span>
            )}
          </span>
        )}
      </div>
      <h3 id={`${activity.id}-title`} className="mb-4 text-base leading-7 font-medium">
        {activity.prompt}
      </h3>

      {/* Disabled until hydrated: input made in the static HTML before React takes over would be lost. */}
      <fieldset disabled={!hydrated} className="m-0 min-w-0 border-0 p-0">
        {children}
      </fieldset>

      <div className="mt-5 border-t pt-4">
        <div className="flex flex-wrap gap-2">
          {level < 3 && (
            <Button variant="ghost" size="sm" onClick={() => setLevel(level + 1)}>
              <Lightbulb aria-hidden />
              {level === 0 ? "Show hint" : level === 1 ? "Another hint" : "Show solution"}
            </Button>
          )}
        </div>
        <div aria-live="polite">
          {level >= 1 && <HintText label="Hint 1">{activity.hints[0]}</HintText>}
          {level >= 2 && <HintText label="Hint 2">{activity.hints[1]}</HintText>}
          {level >= 3 && <HintText label="Solution">{activity.solution}</HintText>}
        </div>
      </div>
    </section>
  );
}

function HintText({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <p className="mt-3 rounded-md bg-muted/60 px-3 py-2 text-sm leading-6">
      <span className="font-semibold">{label}: </span>
      {children}
    </p>
  );
}

export function Feedback({
  tone,
  title,
  children,
}: {
  tone: "correct" | "incorrect" | "neutral";
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mt-4 rounded-lg border px-4 py-3 text-sm leading-6",
        tone === "correct" && "border-success-border bg-success-surface",
        tone === "incorrect" && "sdp-nudge border-destructive-border bg-destructive-surface",
        tone === "neutral" && "border-info-border bg-info-surface",
      )}
    >
      <p className="flex items-center gap-2 font-semibold">
        {tone === "correct" && <CheckCircle2 className="sdp-pop size-4 shrink-0 text-success" aria-hidden />}
        {title}
      </p>
      {children && <div className="mt-1 space-y-2">{children}</div>}
    </div>
  );
}
