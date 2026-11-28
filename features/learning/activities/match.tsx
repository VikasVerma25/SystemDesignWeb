"use client";

import { Check, X } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Activity } from "@/content/schema";
import { seededShuffle } from "@/lib/shuffle";
import { Feedback } from "./shell";

type Props = { activity: Extract<Activity, { type: "match" }>; onAnswer: (correct: boolean) => void };

/** Keyboard-friendly matching: one select per left-hand item. */
export function Match({ activity, onAnswer }: Props) {
  const uid = useId();
  const choices = seededShuffle(
    activity.pairs.map((p) => p.right),
    activity.id,
  );
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const rightCount = activity.pairs.filter((p, i) => answers[i] === p.right).length;
  const allRight = rightCount === activity.pairs.length;
  const complete = activity.pairs.every((_, i) => answers[i]);

  return (
    <div>
      <div className="grid gap-3">
        {activity.pairs.map((p, i) => {
          const ok = answers[i] === p.right;
          return (
            <div key={i} className="grid items-center gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_1.25rem]">
              <label htmlFor={`${uid}-${i}`} className="text-sm font-medium">
                {p.left}
              </label>
              <select
                id={`${uid}-${i}`}
                disabled={checked}
                value={answers[i] ?? ""}
                onChange={(e) => setAnswers({ ...answers, [i]: e.target.value })}
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-80"
              >
                <option value="">Choose…</option>
                {choices.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {checked &&
                (ok ? (
                  <Check className="size-5 text-emerald-600" aria-label="correct" />
                ) : (
                  <X className="size-5 text-amber-600" aria-label="incorrect" />
                ))}
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex gap-2">
        {!checked ? (
          <Button
            disabled={!complete}
            onClick={() => {
              setChecked(true);
              onAnswer(allRight);
            }}
          >
            Check matches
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
            title={allRight ? "All matched" : `${rightCount} of ${activity.pairs.length} correct`}
          >
            {!allRight && <p>Change the ones marked incorrect and check again.</p>}
          </Feedback>
        )}
      </div>
    </div>
  );
}
