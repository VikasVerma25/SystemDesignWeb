/** Circular progress in a roadmap stage colour, e.g. units done in the current topic. */
export function ProgressRing({ value, max, stage, size = 88, label }: { value: number; max: number; stage: number; size?: number; label: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div role="img" data-stage={stage} aria-label={`${label}: ${pct}%`} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" className="stroke-muted" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className="stroke-stage transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="font-heading text-xl font-bold tabular-nums">{pct}%</span>
    </div>
  );
}
