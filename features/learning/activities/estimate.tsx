"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Activity } from "@/content/schema";
import { Feedback } from "./shell";

type Props = { activity: Extract<Activity, { type: "estimate" }>; onAnswer: (correct: boolean) => void };

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

/** "1,200", "1.2k", "3e6", "2m" -> number. */
export function parseEstimate(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/,/g, "").replace(/_/g, "");
  const m = s.match(/^(\d+(?:\.\d+)?(?:e\d+)?)\s*([kmb])?$/);
  if (!m) return null;
  const mult = { k: 1e3, m: 1e6, b: 1e9 }[m[2] as "k" | "m" | "b"] ?? 1;
  return Number(m[1]) * mult;
}

export function Estimate({ activity, onAnswer }: Props) {
  const id = useId();
  const [raw, setRaw] = useState("");
  const [result, setResult] = useState<{ value: number; ok: boolean } | null>(null);
  const parsed = parseEstimate(raw);
  const value = parsed !== null && parsed > 0 ? parsed : null;
  const low = activity.answer * (1 - activity.tolerance);
  const high = activity.answer * (1 + activity.tolerance);

  return (
    <div>
      <div className="mb-4 rounded-lg bg-muted/50 px-4 py-3 text-sm">
        <p className="font-medium">Assumptions</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          {activity.assumptions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </div>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (value === null) return;
          const ok = value >= low && value <= high;
          setResult({ value, ok });
          onAnswer(ok);
        }}
      >
        <div className="grid gap-1">
          <label htmlFor={id} className="text-sm font-medium">
            Your estimate ({activity.unit})
          </label>
          <input
            id={id}
            inputMode="decimal"
            autoComplete="off"
            value={raw}
            onChange={(e) => {
              setRaw(e.target.value);
              setResult(null);
            }}
            placeholder="e.g. 1200 or 1.2k"
            aria-describedby={`${id}-help`}
            className="h-10 w-48 rounded-lg border bg-background px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          />
        </div>
        <Button type="submit" disabled={value === null}>
          Check estimate
        </Button>
        <p id={`${id}-help`} className="w-full text-xs text-muted-foreground">
          Round numbers are fine. You can use k (thousand), m (million) or b (billion).
        </p>
      </form>
      <div aria-live="polite">
        {result && (
          <Feedback
            tone={result.ok ? "correct" : "incorrect"}
            title={
              result.ok
                ? "Good estimate"
                : result.value < low
                  ? `Too low: about ${fmt(activity.answer / result.value)}× under`
                  : `Too high: about ${fmt(result.value / activity.answer)}× over`
            }
          >
            <p>
              Reference answer: about <strong>{fmt(activity.answer)}</strong> {activity.unit}. Anything from {fmt(low)}{" "}
              to {fmt(high)} counts: in interviews the order of magnitude matters more than precision.
            </p>
            {!result.ok && <p>Edit your number and check again, or open a hint.</p>}
          </Feedback>
        )}
      </div>
    </div>
  );
}
