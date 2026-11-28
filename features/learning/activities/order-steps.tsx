"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Activity } from "@/content/schema";
import { seededShuffle } from "@/lib/shuffle";
import { cn } from "@/lib/utils";
import { Feedback } from "./shell";

type Props = { activity: Extract<Activity, { type: "order-steps" }>; onAnswer: (correct: boolean) => void };

/** Reorder with buttons (keyboard and screen-reader friendly), not drag-only. */
export function OrderSteps({ activity, onAnswer }: Props) {
  const [order, setOrder] = useState(() => seededShuffle(activity.steps, activity.id));
  const [checked, setChecked] = useState(false);
  const [announce, setAnnounce] = useState("");
  const inPlace = order.filter((s, i) => s === activity.steps[i]).length;
  const allRight = inPlace === order.length;

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    setAnnounce(`Moved to position ${j + 1}: ${next[j]}`);
  };

  return (
    <div>
      <ol className="grid gap-2">
        {order.map((step, i) => (
          <li
            key={step}
            className={cn(
              "flex items-center gap-3 rounded-lg border bg-background px-3 py-2 text-sm leading-6",
              checked && step === activity.steps[i] && "border-emerald-600/60",
              checked && step !== activity.steps[i] && "border-amber-500/60",
            )}
          >
            <span className="w-5 shrink-0 text-center font-mono text-xs text-muted-foreground">{i + 1}</span>
            <span className="flex-1">{step}</span>
            <span className="flex shrink-0 gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={checked || i === 0}
                onClick={() => move(i, -1)}
                aria-label={`Move up: ${step}`}
              >
                <ArrowUp />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                disabled={checked || i === order.length - 1}
                onClick={() => move(i, 1)}
                aria-label={`Move down: ${step}`}
              >
                <ArrowDown />
              </Button>
            </span>
          </li>
        ))}
      </ol>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      <div className="mt-4 flex gap-2">
        {!checked ? (
          <Button
            onClick={() => {
              setChecked(true);
              onAnswer(allRight);
            }}
          >
            Check order
          </Button>
        ) : (
          !allRight && (
            <Button variant="outline" onClick={() => setChecked(false)}>
              Try again
            </Button>
          )
        )}
      </div>
      <div aria-live="polite">
        {checked && (
          <Feedback
            tone={allRight ? "correct" : "incorrect"}
            title={allRight ? "Correct order" : `${inPlace} of ${order.length} steps in the right place`}
          >
            {!allRight && <p>Steps with an amber border are out of place. Rearrange and check again.</p>}
          </Feedback>
        )}
      </div>
    </div>
  );
}
