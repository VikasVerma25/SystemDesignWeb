import { describe, expect, it } from "vitest";
import { advance, burst, initialState } from "@/features/learning/visuals/token-bucket-model";

const run = (config: Parameters<typeof initialState>[0], seconds: number, dt = 0.1) => {
  let s = initialState(config);
  for (let t = 0; t < seconds - 1e-9; t += dt) s = advance(s, config, dt);
  return s;
};

describe("token bucket model", () => {
  it("accepts everything when requests are slower than the refill rate", () => {
    const s = run({ capacity: 5, refillPerSec: 2, requestsPerSec: 1 }, 30);
    expect(s.rejected).toBe(0);
    expect(s.accepted).toBe(31); // t = 0, 1, ..., 30
  });

  it("long-run accepted rate equals the refill rate plus the initial bucket", () => {
    // Matches the lesson's estimate question: capacity 10, refill 2/s, 5 req/s for 60s ≈ 130.
    const s = run({ capacity: 10, refillPerSec: 2, requestsPerSec: 5 }, 60);
    expect(s.accepted).toBeGreaterThanOrEqual(128);
    expect(s.accepted).toBeLessThanOrEqual(131);
    expect(s.accepted + s.rejected).toBe(301);
  });

  it("allows a burst up to capacity, then rejects", () => {
    const s = burst(initialState({ capacity: 10, refillPerSec: 1, requestsPerSec: 0 }), 15);
    expect(s.accepted).toBe(10);
    expect(s.rejected).toBe(5);
    expect(s.tokens).toBe(0);
  });

  it("refills over time but never above capacity", () => {
    const config = { capacity: 4, refillPerSec: 1, requestsPerSec: 0 };
    let s = burst(initialState(config), 4);
    s = advance(s, config, 2.5);
    expect(s.tokens).toBeCloseTo(2.5);
    s = advance(s, config, 100);
    expect(s.tokens).toBe(4);
  });

  it("gives the same result regardless of step size", () => {
    const config = { capacity: 3, refillPerSec: 1.5, requestsPerSec: 4 };
    const a = run(config, 10, 0.05);
    const b = run(config, 10, 0.5);
    expect(a.accepted).toBe(b.accepted);
    expect(a.rejected).toBe(b.rejected);
  });

  it("keeps only recent events", () => {
    const s = run({ capacity: 1, refillPerSec: 1, requestsPerSec: 10 }, 10);
    expect(s.recent).toHaveLength(40);
  });
});
