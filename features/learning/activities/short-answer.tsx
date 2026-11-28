"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Activity } from "@/content/schema";
import { Feedback } from "./shell";

type Props = { activity: Extract<Activity, { type: "short-answer" }>; onAnswer: (correct: null) => void };

/** Free text, self-assessed against a rubric. Never keyword-graded. */
export function ShortAnswer({ activity, onAnswer }: Props) {
  const id = useId();
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [ticked, setTicked] = useState<Set<number>>(new Set());

  return (
    <div>
      <label htmlFor={id} className="sr-only">
        Your answer
      </label>
      <textarea
        id={id}
        rows={5}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write a few sentences, as you would say them in an interview."
        className="w-full rounded-lg border bg-background px-3 py-2 text-sm leading-6 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      />
      <div className="mt-3">
        <Button
          disabled={text.trim().length < 10}
          onClick={() => {
            setSubmitted(true);
            onAnswer(null);
          }}
        >
          {submitted ? "Update answer" : "Compare with a strong answer"}
        </Button>
      </div>
      <div aria-live="polite">
        {submitted && (
          <>
            <Feedback tone="neutral" title="A strong answer">
              <p>{activity.modelAnswer}</p>
            </Feedback>
            <fieldset className="mt-4 rounded-lg border px-4 py-3 text-sm">
              <legend className="px-1 font-semibold">Check your own answer</legend>
              <p className="mb-2 text-muted-foreground">
                Self-assessment only: tick what your answer covered. Different wording is fine.
              </p>
              {activity.rubric.map((r, i) => (
                <label key={r} className="flex items-start gap-2 py-1">
                  <input
                    type="checkbox"
                    className="mt-1 accent-primary"
                    checked={ticked.has(i)}
                    onChange={() => {
                      const next = new Set(ticked);
                      if (next.has(i)) next.delete(i);
                      else next.add(i);
                      setTicked(next);
                    }}
                  />
                  <span>{r}</span>
                </label>
              ))}
              <p className="mt-2 text-muted-foreground">
                {ticked.size} of {activity.rubric.length} covered
                {ticked.size < activity.rubric.length && ". Worth adding the rest to your notes."}
              </p>
            </fieldset>
          </>
        )}
      </div>
    </div>
  );
}
