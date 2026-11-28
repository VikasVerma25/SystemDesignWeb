/**
 * Token bucket, simulated deterministically.
 * - The bucket holds up to `capacity` tokens and refills continuously at `refillPerSec`.
 * - Each request takes one token; with less than one token available it is rejected.
 * - Requests arrive evenly spaced at `requestsPerSec` (0 = none), plus manual bursts.
 */
export type TokenBucketConfig = { capacity: number; refillPerSec: number; requestsPerSec: number };

export type RequestEvent = { t: number; accepted: boolean };

export type TokenBucketState = {
  t: number;
  tokens: number;
  nextArrival: number;
  accepted: number;
  rejected: number;
  /** Most recent requests, newest last. */
  recent: RequestEvent[];
};

const RECENT_LIMIT = 40;

export function initialState(config: TokenBucketConfig): TokenBucketState {
  return { t: 0, tokens: config.capacity, nextArrival: 0, accepted: 0, rejected: 0, recent: [] };
}

function refill(state: TokenBucketState, config: TokenBucketConfig, to: number): TokenBucketState {
  const tokens = Math.min(config.capacity, state.tokens + (to - state.t) * config.refillPerSec);
  return { ...state, t: to, tokens };
}

function arrive(state: TokenBucketState): TokenBucketState {
  // Small epsilon so floating-point refill (e.g. 0.9999999) doesn't wrongly reject.
  const accepted = state.tokens >= 1 - 1e-9;
  return {
    ...state,
    tokens: accepted ? Math.max(0, state.tokens - 1) : state.tokens,
    accepted: state.accepted + (accepted ? 1 : 0),
    rejected: state.rejected + (accepted ? 0 : 1),
    recent: [...state.recent, { t: state.t, accepted }].slice(-RECENT_LIMIT),
  };
}

/** Advance the simulation by `dt` seconds, processing arrivals in time order. */
export function advance(state: TokenBucketState, config: TokenBucketConfig, dt: number): TokenBucketState {
  const end = state.t + dt;
  let s = state;
  if (config.requestsPerSec > 0) {
    const gap = 1 / config.requestsPerSec;
    // A slider change may leave nextArrival far in the past or future; clamp to one gap from now.
    let next = Math.min(Math.max(s.nextArrival, s.t), s.t + gap);
    while (next <= end) {
      s = arrive(refill(s, config, next));
      next += gap;
    }
    s = { ...s, nextArrival: next };
  }
  return refill(s, config, end);
}

/** `n` requests arrive at the same instant. */
export function burst(state: TokenBucketState, n: number): TokenBucketState {
  let s = state;
  for (let i = 0; i < n; i++) s = arrive(s);
  return s;
}
