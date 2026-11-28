import { useId } from "react";
import type { ArchitectureDiagram as Diagram, ComponentKind } from "@/content/schema";
import type { z } from "zod";

type Kind = z.infer<typeof ComponentKind>;

export const KIND_LABELS: Record<Kind, string> = {
  client: "Client",
  dns: "DNS",
  cdn: "CDN",
  "load-balancer": "Load balancer",
  "api-gateway": "API gateway",
  service: "Service",
  cache: "Cache",
  database: "Database",
  "object-storage": "Object storage",
  queue: "Queue",
  worker: "Worker",
  "search-index": "Search index",
};

/**
 * Left-to-right tiers: clients, entry points, compute, then all data stores in one
 * column so a service's arrows fan out instead of running behind other boxes.
 */
const TIER: Record<Kind, number> = {
  client: 0,
  dns: 0,
  cdn: 0,
  "load-balancer": 1,
  "api-gateway": 1,
  service: 2,
  queue: 3,
  cache: 4,
  "search-index": 4,
  database: 4,
  "object-storage": 4,
  worker: 5,
};

const COL_W = 170;
const ROW_H = 84;
const BOX_W = 140;
const BOX_H = 48;

export function layout(diagram: Diagram) {
  const used = [...new Set(diagram.nodes.map((n) => TIER[n.kind]))].sort((a, b) => a - b);
  const col = new Map(used.map((t, i) => [t, i]));
  const rows = new Map<number, number>();
  const pos = new Map<string, { x: number; y: number }>();
  for (const n of diagram.nodes) {
    const c = col.get(TIER[n.kind])!;
    const r = rows.get(c) ?? 0;
    rows.set(c, r + 1);
    pos.set(n.id, { x: 20 + c * COL_W + BOX_W / 2, y: 30 + r * ROW_H + BOX_H / 2 });
  }
  const width = Math.max(1, used.length) * COL_W + 10;
  const height = Math.max(1, ...rows.values()) * ROW_H + 20;
  return { pos, width, height };
}

/** Read-only rendering with an automatic tiered layout. */
export function ArchitectureDiagram({ diagram, label }: { diagram: Diagram; label: string }) {
  const uid = useId();
  if (!diagram.nodes.length)
    return <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">No components yet.</p>;
  const { pos, width, height } = layout(diagram);

  return (
    <div className="overflow-x-auto rounded-lg border bg-background p-2">
      {/* Keeps a readable minimum size; scrolls inside its box on narrow screens instead of shrinking. */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: "100%", minWidth: width * 0.8, maxHeight: 420 }}
        role="img"
        aria-label={label}
      >
        <defs>
          <marker id={`${uid}-a`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" className="fill-foreground/60" />
          </marker>
        </defs>
        {diagram.edges.map((e, i) => {
          const a = pos.get(e.from);
          const b = pos.get(e.to);
          if (!a || !b) return null;
          // Stop the arrow at the box edge.
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const pad = Math.min(BOX_W / 2 / Math.abs(dx / len || 1e-9), BOX_H / 2 / Math.abs(dy / len || 1e-9)) + 4;
          const x2 = b.x - (dx / len) * pad;
          const y2 = b.y - (dy / len) * pad;
          return (
            <g key={i}>
              <line x1={a.x} y1={a.y} x2={x2} y2={y2} className="stroke-foreground/50" strokeWidth="1.75" markerEnd={`url(#${uid}-a)`} />
              {e.label && (
                <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 6} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                  {e.label}
                </text>
              )}
            </g>
          );
        })}
        {diagram.nodes.map((n) => {
          const p = pos.get(n.id)!;
          return (
            <g key={n.id}>
              <rect x={p.x - BOX_W / 2} y={p.y - BOX_H / 2} width={BOX_W} height={BOX_H} rx="9" className="fill-card stroke-primary/60" strokeWidth="1.5" />
              <text x={p.x} y={p.y - 2} textAnchor="middle" className="fill-foreground text-[12.5px] font-medium">
                {n.label.length > 20 ? n.label.slice(0, 19) + "…" : n.label}
              </text>
              <text x={p.x} y={p.y + 14} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                {KIND_LABELS[n.kind]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
