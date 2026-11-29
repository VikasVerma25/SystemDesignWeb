import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  max,
  label,
  className,
  stage,
}: {
  value: number;
  max: number;
  /** Accessible name, e.g. "Stage 1 progress". */
  label: string;
  className?: string;
  /** Colour the bar with a roadmap stage colour (0–6) instead of the brand colour. */
  stage?: number;
}) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value} of ${max}`}
      data-stage={stage}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div className={cn("h-full rounded-full transition-[width] duration-500", stage === undefined ? "bg-primary" : "bg-stage")} style={{ width: `${pct}%` }} />
    </div>
  );
}
