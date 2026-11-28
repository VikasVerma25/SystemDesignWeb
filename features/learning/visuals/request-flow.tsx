"use client";

import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

type NodeId = "browser" | "dns" | "lb" | "app" | "cache" | "db";
type Step = { from: NodeId; to: NodeId; text: string };

const NODES: Record<NodeId, { x: number; y: number; label: string }> = {
  browser: { x: 70, y: 150, label: "Browser" },
  dns: { x: 70, y: 40, label: "DNS" },
  lb: { x: 260, y: 150, label: "Load balancer" },
  app: { x: 450, y: 150, label: "App server" },
  cache: { x: 640, y: 70, label: "Cache" },
  db: { x: 640, y: 230, label: "Database" },
};

const START: Step[] = [
  { from: "browser", to: "dns", text: "The browser asks DNS: what is the IP address of shop.example.com?" },
  { from: "dns", to: "browser", text: "DNS answers with the IP address of the load balancer (browsers cache this answer)." },
  { from: "browser", to: "lb", text: "The browser opens a secure connection and sends the HTTP request: GET /products/42." },
  { from: "lb", to: "app", text: "The load balancer picks a healthy app server and forwards the request." },
  { from: "app", to: "cache", text: "The app server first checks the cache for product 42." },
];
const HIT: Step[] = [{ from: "cache", to: "app", text: "Cache hit: the data is in memory and comes back in about a millisecond." }];
const MISS: Step[] = [
  { from: "cache", to: "app", text: "Cache miss: product 42 isn't cached yet." },
  { from: "app", to: "db", text: "The app server queries the database: slower, because it may read from disk." },
  { from: "db", to: "app", text: "The database returns the product row." },
  { from: "app", to: "cache", text: "The app server stores the result in the cache so the next request is a hit." },
];
const END: Step[] = [
  { from: "app", to: "lb", text: "The app server builds the HTTP response (200 OK with the product as JSON)." },
  { from: "lb", to: "browser", text: "The load balancer passes the response back and the browser renders the page." },
];

export function RequestFlow({ initialMode = "miss" }: { initialMode?: "hit" | "miss" }) {
  const uid = useId();
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState(initialMode);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const steps = [...START, ...(mode === "hit" ? HIT : MISS), ...END];
  const step = steps[index];
  const last = index === steps.length - 1;

  // Playback stops by itself on the last step.
  const isPlaying = playing && !last;

  useEffect(() => {
    if (!isPlaying) return;
    const t = setTimeout(() => setIndex((i) => i + 1), 1800);
    return () => clearTimeout(t);
  }, [isPlaying, index]);

  const touched = new Set(steps.slice(0, index + 1).flatMap((s) => [s.from, s.to]));
  const from = NODES[step.from];
  const to = NODES[step.to];
  const skippedDb = mode === "hit";

  return (
    <figure className="my-6 rounded-xl border bg-background p-4 sm:p-5" aria-label="Request flow diagram">
      <fieldset className="mb-3 flex flex-wrap items-center gap-4 text-sm">
        <legend className="sr-only">Cache scenario</legend>
        {(["miss", "hit"] as const).map((m) => (
          <label key={m} className="flex items-center gap-2">
            <input
              type="radio"
              name={`${uid}-mode`}
              checked={mode === m}
              onChange={() => {
                setMode(m);
                setIndex(0);
                setPlaying(false);
              }}
              className="accent-primary"
            />
            {m === "miss" ? "Cache miss (first visit)" : "Cache hit (data already cached)"}
          </label>
        ))}
      </fieldset>

      <svg viewBox="0 0 720 280" className="w-full" role="img" aria-labelledby={`${uid}-step`}>
        <defs>
          <marker id={`${uid}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" className="fill-primary" />
          </marker>
        </defs>
        {/* static connections */}
        {(
          [
            ["browser", "dns"],
            ["browser", "lb"],
            ["lb", "app"],
            ["app", "cache"],
            ["app", "db"],
          ] as [NodeId, NodeId][]
        ).map(([a, b]) => (
          <line
            key={a + b}
            x1={NODES[a].x}
            y1={NODES[a].y}
            x2={NODES[b].x}
            y2={NODES[b].y}
            className="stroke-border"
            strokeWidth="2"
            strokeDasharray={skippedDb && b === "db" ? "6 6" : undefined}
          />
        ))}
        {/* active hop */}
        <line
          x1={from.x}
          y1={from.y}
          x2={to.x + (from.x - to.x) * 0.22}
          y2={to.y + (from.y - to.y) * 0.22}
          className="stroke-primary"
          strokeWidth="4"
          markerEnd={`url(#${uid}-arrow)`}
        />
        {!reducedMotion && (
          <circle r="7" className="fill-primary" key={`${mode}-${index}`}>
            <animate attributeName="cx" from={from.x} to={to.x} dur="0.9s" fill="freeze" />
            <animate attributeName="cy" from={from.y} to={to.y} dur="0.9s" fill="freeze" />
          </circle>
        )}
        {(Object.keys(NODES) as NodeId[]).map((id) => {
          const n = NODES[id];
          const active = id === step.from || id === step.to;
          return (
            <g key={id}>
              <rect
                x={n.x - 62}
                y={n.y - 22}
                width="124"
                height="44"
                rx="10"
                className={cn(
                  "stroke-2 transition-colors",
                  active ? "fill-primary/15 stroke-primary" : touched.has(id) ? "fill-muted stroke-foreground/40" : "fill-background stroke-border",
                )}
              />
              <text x={n.x} y={n.y + 5} textAnchor="middle" className="fill-foreground text-[15px] font-medium">
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>

      <p id={`${uid}-step`} className="mt-3 min-h-12 rounded-lg bg-muted/50 px-4 py-3 text-sm leading-6" aria-live="polite">
        <span className="font-semibold">
          Step {index + 1} of {steps.length}:{" "}
        </span>
        {step.text}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          <ChevronLeft aria-hidden />
          Back
        </Button>
        <Button size="sm" variant="outline" disabled={last} onClick={() => setIndex(index + 1)}>
          Next
          <ChevronRight aria-hidden />
        </Button>
        <Button
          size="sm"
          onClick={() => {
            if (last) setIndex(0);
            setPlaying(last ? true : !isPlaying);
          }}
          aria-pressed={isPlaying}
        >
          {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
          {isPlaying ? "Pause" : last ? "Replay" : "Play"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setIndex(0);
            setPlaying(false);
          }}
        >
          <RotateCcw aria-hidden />
          Reset
        </Button>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium">All steps as text</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-6">
          {steps.map((s, i) => (
            <li key={i} aria-current={i === index ? "step" : undefined} className={cn(i === index && "font-semibold")}>
              {s.text}
            </li>
          ))}
        </ol>
      </details>
    </figure>
  );
}
