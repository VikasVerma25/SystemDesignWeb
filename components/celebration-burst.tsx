const COLORS = ["var(--stage-0)", "var(--warm)", "var(--stage-5)", "var(--stage-2)", "var(--stage-6)", "var(--success)"];

/** A one-off confetti burst around its (relative) parent. Decorative; CSS hides it when celebrations are off. */
export function CelebrationBurst({
  count = 12,
  distance = 34,
  delay = 0,
  size = 6,
}: {
  count?: number;
  distance?: number;
  /** ms before the burst starts, to stagger several bursts. */
  delay?: number;
  /** Dot size in px. */
  size?: number;
}) {
  return (
    <span
      aria-hidden
      className="sdp-burst pointer-events-none absolute inset-0"
      style={{ "--burst-delay": `${delay}ms`, "--burst-size": `${size}px` } as React.CSSProperties}
    >
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * 2 * Math.PI;
        const r = distance * (i % 2 ? 1 : 0.7);
        return (
          <span
            key={i}
            style={
              {
                background: COLORS[i % COLORS.length],
                "--dx": `${Math.round(Math.cos(angle) * r)}px`,
                "--dy": `${Math.round(Math.sin(angle) * r)}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </span>
  );
}

/** Confetti falling across its (relative, overflow-hidden) parent once. Decorative. */
export function ConfettiRain({ count = 48 }: { count?: number }) {
  return (
    <span aria-hidden className="sdp-confetti pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: count }, (_, i) => {
        // Deterministic scatter (golden-ratio steps), so server and client agree and nothing clumps.
        const f = (i * 0.618034) % 1;
        const g = (i * 0.414214) % 1;
        return (
          <span
            key={i}
            style={
              {
                left: `${(f * 100).toFixed(1)}%`,
                background: COLORS[i % COLORS.length],
                borderRadius: i % 3 ? "2px" : "9999px",
                "--fall-delay": `${Math.round(g * 900)}ms`,
                "--fall-dur": `${2200 + Math.round(f * 1400)}ms`,
                "--drift": `${Math.round((g - 0.5) * 160)}px`,
                "--spin": `${(i % 2 ? 1 : -1) * (360 + Math.round(f * 540))}deg`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </span>
  );
}
