"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Feedback } from "./shell";

type Option = { id: string; text: string; correct: boolean; explanation: string };

/**
 * Single-answer question used by mcq, spot-the-flaw, predict-reveal and simulation.
 * Wrong answers explain why and invite a retry; the right answer is never forced on the learner.
 */
export function ChoiceQuestion({
  options,
  onAnswer,
  reveal,
  checkLabel = "Check answer",
}: {
  options: Option[];
  onAnswer: (correct: boolean) => void;
  /** Shown after any answer (predict-reveal: "here's what actually happens"). */
  reveal?: string;
  checkLabel?: string;
}) {
  const name = useId();
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const chosen = options.find((o) => o.id === selected);
  const locked = checked && chosen?.correct;

  return (
    <div>
      <fieldset disabled={checked}>
        <legend className="sr-only">Choose one answer</legend>
        <div className="grid gap-2">
          {options.map((o) => {
            const isChosen = selected === o.id;
            return (
              <label
                key={o.id}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-sm leading-6 transition-colors hover:bg-muted/60 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                  isChosen && "border-primary bg-primary/5",
                  checked && isChosen && o.correct && "border-success bg-success-surface",
                  checked && isChosen && !o.correct && "border-destructive bg-destructive-surface",
                  checked && "cursor-default",
                )}
              >
                <input
                  type="radio"
                  name={name}
                  value={o.id}
                  checked={isChosen}
                  onChange={() => setSelected(o.id)}
                  className="mt-1 accent-primary"
                />
                <span>{o.text}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-4 flex gap-2">
        {!checked && (
          <Button
            disabled={!selected}
            onClick={() => {
              setChecked(true);
              onAnswer(Boolean(chosen?.correct));
            }}
          >
            {checkLabel}
          </Button>
        )}
        {checked && !locked && (
          <Button
            variant="outline"
            onClick={() => {
              setChecked(false);
              setSelected(null);
            }}
          >
            Try again
          </Button>
        )}
      </div>

      <div aria-live="polite">
        {checked && chosen && (
          <Feedback tone={chosen.correct ? "correct" : "incorrect"} title={chosen.correct ? "Correct" : "Not quite"}>
            <p>{chosen.explanation}</p>
          </Feedback>
        )}
        {checked && reveal && (
          <Feedback tone="neutral" title="What actually happens">
            <p>{reveal}</p>
          </Feedback>
        )}
      </div>
    </div>
  );
}
