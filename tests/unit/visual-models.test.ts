import { describe, expect, it } from "vitest";
import { cacheStats, scalingStats } from "@/features/learning/visuals/models";
import { DIAGRAMS } from "@/features/learning/visuals/diagrams";
import type { DiagramStep } from "@/features/learning/visuals/step-diagram";

describe("cache model", () => {
  it("matches the lesson's worked example", () => {
    // 90% hits, 1 ms cache, 20 ms DB: 1 + 0.1 * 20 = 3 ms; DB sees 10% of traffic.
    const s = cacheStats({ hitRatio: 0.9, cacheMs: 1, dbMs: 20, qps: 10_000 });
    expect(s.avgLatencyMs).toBeCloseTo(3);
    expect(s.dbQps).toBeCloseTo(1000);
  });
  it("a 0% hit ratio is slower than no cache by the cache check", () => {
    expect(cacheStats({ hitRatio: 0, cacheMs: 1, dbMs: 20, qps: 100 }).avgLatencyMs).toBe(21);
  });
});

describe("scaling model", () => {
  const base = { size: 4 as const, servers: 4, traffic: 3500, failed: false };
  it("same capacity, different failure behaviour", () => {
    expect(scalingStats({ ...base, mode: "vertical" })).toMatchObject({ capacity: 4000, dropped: 0 });
    expect(scalingStats({ ...base, mode: "horizontal" })).toMatchObject({ capacity: 4000, dropped: 0 });
    expect(scalingStats({ ...base, mode: "vertical", failed: true })).toMatchObject({ capacity: 0, served: 0, dropped: 3500 });
    expect(scalingStats({ ...base, mode: "horizontal", failed: true })).toMatchObject({ capacity: 3000, served: 3000, dropped: 500 });
  });
  it("big machines cost disproportionately more", () => {
    expect(scalingStats({ ...base, mode: "vertical", size: 8 }).relativeCost).toBeGreaterThan(8);
  });
});

describe("step diagrams", () => {
  it("every step refers only to nodes the diagram defines", () => {
    for (const [id, d] of Object.entries(DIAGRAMS)) {
      const nodes = new Set(Object.keys(d.nodes));
      const used = [
        ...d.edges.flatMap(([a, b]) => [a, b]),
        ...d.steps.flatMap((s: DiagramStep) => [
          ...(s.moves ?? []).flat(),
          ...(s.cut ?? []).flat(),
          ...(s.hidden ?? []),
          ...Object.keys({ ...s.states, ...s.notes, ...s.levels }),
        ]),
      ];
      expect(used.filter((n) => !nodes.has(n)), id).toEqual([]);
    }
  });

  it("each diagram asks one question, before its last step, with exactly one right answer", () => {
    for (const [id, d] of Object.entries(DIAGRAMS)) {
      const asks = d.steps.map((s: DiagramStep, i) => ({ i, p: s.predict })).filter((x) => x.p);
      expect(asks.length, id).toBe(1);
      expect(asks[0].i, id).toBeLessThan(d.steps.length - 1);
      expect(asks[0].p!.options.filter((o) => o.correct).length, id).toBe(1);
    }
  });
});
