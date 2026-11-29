"use client";

import { Pause, Play, Timer as TimerIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TIMED_MINUTES } from "@/lib/domain/interview";
import { cn } from "@/lib/utils";

const fmt = (s: number) => `${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, "0")}`;

/** Countdown for timed mocks. Pausable; elapsed time is saved so a refresh doesn't reset it. Never blocks. */
export function InterviewTimer({ initialElapsed, onSave }: { initialElapsed: number; onSave: (elapsedSec: number) => void }) {
  const [elapsed, setElapsed] = useState(initialElapsed);
  const [running, setRunning] = useState(true);
  const latest = useRef(elapsed);
  const saveRef = useRef(onSave);
  useEffect(() => {
    latest.current = elapsed;
    saveRef.current = onSave;
  });

  useEffect(() => {
    if (!running) return;
    const tick = setInterval(() => setElapsed((e) => e + 1), 1000);
    const save = setInterval(() => saveRef.current(latest.current), 15_000);
    return () => {
      clearInterval(tick);
      clearInterval(save);
      saveRef.current(latest.current);
    };
  }, [running]);

  const remaining = TIMED_MINUTES * 60 - elapsed;
  const over = remaining <= 0;

  return (
    <div
      className={cn(
        // Stays in view under the sticky site header while you scroll through a step.
        "sticky top-16 z-30 flex flex-wrap items-center gap-3 rounded-xl border px-4 py-2 text-sm shadow-(--shadow-raised)",
        over ? "border-warning-border bg-warning-surface" : "bg-card",
      )}
    >
      <TimerIcon className="size-5 text-section-ink" aria-hidden />
      <span className="font-heading text-2xl font-bold tabular-nums" aria-label={over ? "Time is up" : `${fmt(remaining)} remaining`}>
        {over ? `+${fmt(remaining)}` : fmt(remaining)}
      </span>
      <span className="flex-1 text-muted-foreground">
        {over ? "Time's up. Finish your summary and self-assess; there's no penalty." : `of ${TIMED_MINUTES} minutes`}
      </span>
      <Button size="sm" variant="ghost" onClick={() => setRunning(!running)} aria-pressed={!running}>
        {running ? <Pause aria-hidden /> : <Play aria-hidden />}
        {running ? "Pause" : "Resume"}
      </Button>
    </div>
  );
}
