/** Cache-aside: every request checks the cache; misses also go to the database. */
export function cacheStats(input: { hitRatio: number; cacheMs: number; dbMs: number; qps: number }) {
  const miss = 1 - input.hitRatio;
  return {
    avgLatencyMs: input.cacheMs + miss * input.dbMs,
    dbQps: miss * input.qps,
  };
}

/**
 * Illustrative capacity model (stated in the UI): one "standard" server handles 1,000 req/s.
 * Bigger machines cost disproportionately more; that's the assumption being taught.
 */
export const SERVER_RPS = 1000;
export const VERTICAL_SIZES = [1, 2, 4, 8] as const;
const VERTICAL_COST = { 1: 1, 2: 2.3, 4: 5.5, 8: 14 } as const;

export function scalingStats(input: {
  mode: "vertical" | "horizontal";
  size: (typeof VERTICAL_SIZES)[number];
  servers: number;
  traffic: number;
  failed: boolean;
}) {
  const capacity =
    input.mode === "vertical"
      ? input.failed
        ? 0
        : input.size * SERVER_RPS
      : Math.max(0, input.servers - (input.failed ? 1 : 0)) * SERVER_RPS;
  const served = Math.min(capacity, input.traffic);
  return {
    capacity,
    served,
    dropped: input.traffic - served,
    relativeCost: input.mode === "vertical" ? VERTICAL_COST[input.size] : input.servers,
  };
}
