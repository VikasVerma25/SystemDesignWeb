"use client";

import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

export type NodeState = "active" | "down" | "hot" | "stale" | "new";

export type DiagramNode = {
  x: number;
  y: number;
  label: string;
  /** "dot" = small marker (keys on a ring, tokens); default is a labelled box. */
  shape?: "box" | "dot";
  /** Box width; default 124. */
  w?: number;
};

export type DiagramStep = {
  title?: string;
  text: string;
  /** Packets that travel this step, as [from, to] node ids. */
  moves?: [string, string][];
  states?: Partial<Record<string, NodeState>>;
  /** Small text under a node: a version, a counter, an owner. */
  notes?: Partial<Record<string, string>>;
  /** 0–1 fill level drawn inside a box (queue backlog, load). */
  levels?: Partial<Record<string, number>>;
  /** Links shown as broken this step. */
  cut?: [string, string][];
  /** Nodes not on the diagram yet (or any more). */
  hidden?: string[];
  /** Asked after this step; Next and autoplay wait for an answer. The next step shows the outcome. */
  predict?: {
    question: string;
    options: { text: string; correct?: true }[];
    why: string;
  };
};

export type Diagram = {
  label: string;
  height: number;
  nodes: Record<string, DiagramNode>;
  edges: [string, string, "dashed"?][];
  /** Draws a circle behind the nodes (hash ring). */
  ring?: { cx: number; cy: number; r: number };
  steps: DiagramStep[];
};

const WIDTH = 720;

const STATE_CLASS: Record<NodeState | "touched" | "idle", string> = {
  active: "fill-primary/15 stroke-primary",
  new: "fill-success/15 stroke-success",
  hot: "fill-warning/30 stroke-warning",
  stale: "fill-warning/10 stroke-warning",
  down: "fill-destructive/10 stroke-destructive",
  touched: "fill-muted stroke-foreground/40",
  idle: "fill-background stroke-border",
};

/** Where the line from a's centre towards b leaves a's shape, so arrows don't cross labels. */
function exit(a: DiagramNode, b: DiagramNode) {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const t = a.shape === "dot" ? 13 / Math.hypot(dx, dy) : Math.min(((a.w ?? 124) / 2 + 4) / Math.abs(dx), 26 / Math.abs(dy));
  return { x: a.x + dx * t, y: a.y + dy * t };
}

const pair = (a: string, b: string) => (x: [string, string]) => (x[0] === a && x[1] === b) || (x[0] === b && x[1] === a);

/** Step-through animated diagram: Back/Next, Play/Pause, packets that move between nodes. */
export function StepDiagram({ diagram, children }: { diagram: Diagram; children?: React.ReactNode }) {
  const uid = useId();
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Chosen option per step index, for steps with a prediction question.
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const { steps, nodes } = diagram;
  const step = steps[index];
  const last = index === steps.length - 1;
  const chosen = answers[index];
  const awaiting = step.predict !== undefined && chosen === undefined;

  // Playback stops by itself on the last step, and waits on an unanswered question.
  const isPlaying = playing && !last && !awaiting;
  const readingChars = step.text.length + (step.predict ? step.predict.why.length : 0);

  useEffect(() => {
    if (!isPlaying) return;
    // Long captions need more reading time than short ones.
    const t = setTimeout(() => setIndex((i) => i + 1), Math.max(1800, readingChars * 40));
    return () => clearTimeout(t);
  }, [isPlaying, index, readingChars]);

  const restart = (play: boolean) => {
    setIndex(0);
    setAnswers({});
    setPlaying(play);
  };

  const hidden = new Set(step.hidden);
  const shown = (id: string) => !hidden.has(id);
  const moves = step.moves ?? [];
  const touched = new Set(steps.slice(0, index).flatMap((s) => (s.moves ?? []).flat()));
  const stateOf = (id: string) => step.states?.[id] ?? (moves.some((m) => m.includes(id)) ? "active" : touched.has(id) ? "touched" : "idle");

  return (
    <figure className="my-6 rounded-xl border bg-background p-4 sm:p-5" aria-label={diagram.label}>
      {children}
      <svg viewBox={`0 0 ${WIDTH} ${diagram.height}`} className="w-full" role="img" aria-labelledby={`${uid}-step`}>
        <defs>
          <marker id={`${uid}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" className="fill-primary" />
          </marker>
        </defs>
        {diagram.ring && <circle {...diagram.ring} className="fill-none stroke-border" strokeWidth="3" />}
        {diagram.edges
          .filter(([a, b]) => shown(a) && shown(b))
          .map(([a, b, style]) => {
            const broken = step.cut?.some(pair(a, b));
            const [p, q] = [exit(nodes[a], nodes[b]), exit(nodes[b], nodes[a])];
            return (
              <g key={a + b}>
                <line
                  x1={p.x}
                  y1={p.y}
                  x2={q.x}
                  y2={q.y}
                  className={broken ? "stroke-destructive" : "stroke-border"}
                  strokeWidth="2"
                  strokeDasharray={broken || style ? "6 6" : undefined}
                />
                {broken && (
                  <text x={(p.x + q.x) / 2} y={(p.y + q.y) / 2 + 7} textAnchor="middle" className="fill-destructive text-[22px] font-bold">
                    ✕
                  </text>
                )}
              </g>
            );
          })}
        {moves.map(([a, b]) => {
          const [from, to] = [nodes[a], nodes[b]];
          const [start, end] = [exit(from, to), exit(to, from)];
          return (
            <g key={`${index}-${a}-${b}`}>
              <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} className="stroke-primary" strokeWidth="3" markerEnd={`url(#${uid}-arrow)`} />
              {!reducedMotion && (
                <circle r="7" className="fill-primary">
                  <animate attributeName="cx" from={from.x} to={to.x} dur="0.9s" fill="freeze" />
                  <animate attributeName="cy" from={from.y} to={to.y} dur="0.9s" fill="freeze" />
                </circle>
              )}
            </g>
          );
        })}
        {Object.entries(nodes)
          .filter(([id]) => shown(id))
          .map(([id, n]) => {
            const state = stateOf(id);
            const note = step.notes?.[id];
            const level = step.levels?.[id];
            if (n.shape === "dot")
              return (
                <g key={id}>
                  <circle cx={n.x} cy={n.y} r="9" className={cn("stroke-2 transition-colors", STATE_CLASS[state])} />
                  <text x={n.x} y={n.y - 15} textAnchor="middle" className="fill-muted-foreground text-[13px]">
                    {n.label}
                  </text>
                </g>
              );
            const w = n.w ?? 124;
            return (
              <g key={id} opacity={state === "down" ? 0.7 : 1}>
                <rect
                  x={n.x - w / 2}
                  y={n.y - 22}
                  width={w}
                  height="44"
                  rx="10"
                  className={cn("stroke-2 transition-colors", STATE_CLASS[state])}
                  strokeDasharray={state === "down" ? "5 4" : undefined}
                />
                {level !== undefined && (
                  <rect
                    x={n.x - w / 2 + 4}
                    y={n.y + 14}
                    width={(w - 8) * Math.min(1, Math.max(0, level))}
                    height="4"
                    rx="2"
                    className="fill-warning transition-[width] duration-700"
                  />
                )}
                <text x={n.x} y={n.y + 5} textAnchor="middle" className="fill-foreground text-[15px] font-medium">
                  {state === "down" ? `${n.label} ✕` : n.label}
                </text>
                {note && (
                  <text x={n.x} y={n.y + 40} textAnchor="middle" className="fill-muted-foreground font-mono text-[13px]">
                    {note}
                  </text>
                )}
              </g>
            );
          })}
      </svg>

      <p id={`${uid}-step`} className="mt-3 min-h-12 rounded-lg bg-muted/50 px-4 py-3 text-sm leading-6" aria-live="polite">
        <span className="font-semibold">
          Step {index + 1} of {steps.length}
          {step.title ? `, ${step.title}` : ""}:{" "}
        </span>
        {step.text}
      </p>

      {step.predict && (
        <div role="group" aria-labelledby={`${uid}-q`} className="mt-3 rounded-lg border border-section/40 px-4 py-3 text-sm">
          <p id={`${uid}-q`} className="font-medium">
            Predict: {step.predict.question}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {step.predict.options.map((o, i) => (
              <Button
                key={i}
                size="sm"
                variant={chosen === undefined ? "outline" : o.correct ? "default" : chosen === i ? "destructive" : "outline"}
                aria-pressed={chosen === i}
                // Answer is locked once chosen; aria-disabled keeps it readable (disabled would fade it).
                aria-disabled={chosen !== undefined}
                onClick={() => chosen === undefined && setAnswers({ ...answers, [index]: i })}
                className="h-auto min-h-8 whitespace-normal text-left"
              >
                {o.text}
              </Button>
            ))}
          </div>
          <p className="mt-2 leading-6" aria-live="polite">
            {chosen !== undefined && (
              <>
                <span className="font-semibold">{step.predict.options[chosen].correct ? "Right. " : "Not quite. "}</span>
                {step.predict.why}
              </>
            )}
          </p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          <ChevronLeft aria-hidden />
          Back
        </Button>
        <Button size="sm" variant="outline" disabled={last || awaiting} onClick={() => setIndex(index + 1)}>
          Next
          <ChevronRight aria-hidden />
        </Button>
        <Button size="sm" onClick={() => (last ? restart(true) : setPlaying(!isPlaying))} aria-pressed={isPlaying}>
          {isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
          {isPlaying ? "Pause" : last ? "Replay" : "Play"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => restart(false)}>
          <RotateCcw aria-hidden />
          Reset
        </Button>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-medium">All steps as text</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-6">
          {steps.map((s, i) => (
            <li key={i} aria-current={i === index ? "step" : undefined} className={cn(i === index && "font-semibold")}>
              {s.title && <span className="font-medium">{s.title}: </span>}
              {s.text}
            </li>
          ))}
        </ol>
      </details>
    </figure>
  );
}
