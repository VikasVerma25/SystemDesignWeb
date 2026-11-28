"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Activity } from "@/content/schema";
import { cn } from "@/lib/utils";
import { Feedback } from "./shell";

type Props = { activity: Extract<Activity, { type: "multi-select" }>; onAnswer: (correct: boolean) => void };

export function MultiSelect({ activity, onAnswer }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [checked, setChecked] = useState(false);
  const correctIds = new Set(activity.options.filter((o) => o.correct).map((o) => o.id));
  const allRight = correctIds.size === selected.size && [...selected].every((id) => correctIds.has(id));
  const missed = [...correctIds].filter((id) => !selected.has(id)).length;

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  return (
    <div>
      <fieldset disabled={checked}>
        <legend className="sr-only">Select all answers that apply</legend>
        <div className="grid gap-2">
          {activity.options.map((o) => (
            <label
              key={o.id}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-sm leading-6 hover:bg-muted/60 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                selected.has(o.id) && "border-primary bg-primary/5",
              )}
            >
              <input
                type="checkbox"
                checked={selected.has(o.id)}
                onChange={() => toggle(o.id)}
                className="mt-1 accent-primary"
              />
              <span>{o.text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 flex gap-2">
        {!checked ? (
          <Button
            disabled={selected.size === 0}
            onClick={() => {
              setChecked(true);
              onAnswer(allRight);
            }}
          >
            Check answer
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
            title={allRight ? "Correct" : missed > 0 ? `Not quite: you missed ${missed}` : "Not quite"}
          >
            <ul className="list-disc space-y-1 pl-5">
              {activity.options
                .filter((o) => selected.has(o.id))
                .map((o) => (
                  <li key={o.id}>
                    <span className="font-medium">{o.correct ? "Yes: " : "No: "}</span>
                    {o.explanation}
                  </li>
                ))}
            </ul>
          </Feedback>
        )}
      </div>
    </div>
  );
}
