const COLORS = ["var(--stage-0)", "var(--warm)", "var(--stage-5)", "var(--stage-2)", "var(--stage-6)", "var(--success)"];

/** A one-off confetti burst around its (relative) parent. Decorative; CSS hides it when celebrations are off. */
export function CelebrationBurst({ count = 12, distance = 34 }: { count?: number; distance?: number }) {
  return (
    <span aria-hidden className="sdp-burst pointer-events-none absolute inset-0">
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
