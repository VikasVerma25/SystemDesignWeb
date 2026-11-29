"use client";

import { Pause, Play, RotateCcw, StepForward, Zap } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { advance, burst, initialState, type TokenBucketConfig, type TokenBucketState } from "./token-bucket-model";

type Props = Partial<Record<"capacity" | "refillPerSec" | "requestsPerSec", number>>;

export function TokenBucketSim({ capacity = 10, refillPerSec = 2, requestsPerSec = 4 }: Props) {
  const [config, setConfig] = useState<TokenBucketConfig>({ capacity, refillPerSec, requestsPerSec });
  const [sim, setSim] = useState<TokenBucketState>(() => initialState(config));
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("");
  const clipId = useId();

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.25); // clamp after tab switches
      last = now;
      setSim((s) => advance(s, config, dt));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, config]);

  const update = (key: keyof TokenBucketConfig, value: number) => {
    const next = { ...config, [key]: value };
    setConfig(next);
    if (key === "capacity") setSim((s) => ({ ...s, tokens: Math.min(s.tokens, value) }));
  };

  const reset = () => {
    setPlaying(false);
    setSim(initialState(config));
    setStatus("Reset. Bucket is full.");
  };

  const total = sim.accepted + sim.rejected;
  const fill = config.capacity ? sim.tokens / config.capacity : 0;

  return (
    <figure className="my-6 rounded-xl border bg-background p-4 sm:p-5" aria-label="Token bucket simulation">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="grid gap-4">
          <Slider label="Bucket capacity" unit="tokens" min={1} max={20} step={1} value={config.capacity} onChange={(v) => update("capacity", v)} />
          <Slider label="Refill rate" unit="tokens/s" min={0.5} max={10} step={0.5} value={config.refillPerSec} onChange={(v) => update("refillPerSec", v)} />
          <Slider label="Incoming requests" unit="req/s" min={0} max={20} step={0.5} value={config.requestsPerSec} onChange={(v) => update("requestsPerSec", v)} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setPlaying(!playing)} aria-pressed={playing}>
              {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
              {playing ? "Pause" : "Play"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const s = advance(sim, config, 1);
                setSim(s);
                setStatus(`Advanced 1 second. ${s.tokens.toFixed(1)} tokens left.`);
              }}
            >
              <StepForward aria-hidden />
              Step 1s
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const s = burst(sim, 10);
                setSim(s);
                setStatus(`Burst of 10: ${s.accepted - sim.accepted} accepted, ${s.rejected - sim.rejected} rejected.`);
              }}
            >
              <Zap aria-hidden />
              Burst of 10
            </Button>
            <Button size="sm" variant="ghost" onClick={reset}>
              <RotateCcw aria-hidden />
              Reset
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-5">
          <svg viewBox="0 0 80 140" className="h-40 w-auto" role="img" aria-label={`Bucket: ${sim.tokens.toFixed(1)} of ${config.capacity} tokens`}>
            <path d="M8 10 L14 132 H66 L72 10" className="fill-none stroke-foreground/50" strokeWidth="3" strokeLinejoin="round" />
            <clipPath id={clipId}>
              <path d="M10 10 L15.5 130 H64.5 L70 10 Z" />
            </clipPath>
            <rect x="0" y={130 - fill * 120} width="80" height={fill * 120} clipPath={`url(#${clipId})`} className="fill-primary/70" />
            <text x="40" y="78" textAnchor="middle" className="fill-foreground text-[15px] font-semibold">
              {sim.tokens.toFixed(1)}
            </text>
          </svg>
          <div className="min-w-0 text-sm">
            <dl className="grid grid-cols-3 gap-2">
              <Stat label="Accepted" value={sim.accepted} className="text-emerald-700 dark:text-emerald-400" />
              <Stat label="Rejected (429)" value={sim.rejected} className="text-red-700 dark:text-red-400" />
              <Stat label="Time" value={`${sim.t.toFixed(1)}s`} />
            </dl>
            <p className="mt-3 mb-1 text-xs text-muted-foreground">Last {sim.recent.length} requests (newest right)</p>
            <div className="flex min-h-5 flex-wrap gap-1" aria-hidden>
              {sim.recent.map((r, i) => (
                <span
                  key={i}
                  className={cn(
                    "grid size-4 place-items-center rounded-sm text-[10px] leading-none font-bold text-white",
                    r.accepted ? "bg-emerald-600" : "bg-red-600",
                  )}
                >
                  {r.accepted ? "✓" : "✕"}
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {total ? `${Math.round((sim.accepted / total) * 100)}% accepted so far.` : "Press Play or Burst to send requests."}
            </p>
          </div>
        </div>
      </div>
      <figcaption className="mt-4 border-t pt-3 text-sm text-muted-foreground">
        The bucket starts full. Each request takes one token; with no token left, the request is rejected with HTTP 429. Tokens
        drip back in at the refill rate, up to the capacity.
      </figcaption>
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
    </figure>
  );
}

export function Slider(props: {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-1">
      <div className="flex items-baseline justify-between text-sm">
        <label htmlFor={id} className="font-medium">
          {props.label}
        </label>
        <output htmlFor={id} className="font-mono text-xs text-muted-foreground">
          {props.value} {props.unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
        className="accent-primary"
      />
    </div>
  );
}

export function Stat({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className="rounded-lg bg-muted/50 px-2 py-1.5">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className={cn("font-mono text-base font-semibold", className)}>{value}</dd>
    </div>
  );
}
