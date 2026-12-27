import type { ReservePayload } from "../../../lib/ai/limiter-protocol";

/**
 * Pure rate-limit logic (no Cloudflare APIs), unit-tested under Node.
 * The Durable Object runs `tryConsume` inside a synchronous SQLite
 * transaction, so a check-and-increment can never interleave with another
 * request to the same object.
 */

export type WindowSpec = { key: string; limit: number; cost: number; ttlMs: number };

export interface CounterStore {
  get(key: string): number;
  add(key: string, delta: number, expiresAt: number): void;
}

export type ConsumeResult = { ok: true } | { ok: false; key: string };

/** All-or-nothing: either every window has room and all are charged, or none is. */
export function tryConsume(store: CounterStore, windows: readonly WindowSpec[], now: number): ConsumeResult {
  for (const w of windows) {
    if (!(w.limit > 0) || w.cost < 0 || store.get(w.key) + w.cost > w.limit) return { ok: false, key: w.key };
  }
  for (const w of windows) store.add(w.key, w.cost, now + w.ttlMs);
  return { ok: true };
}

export type Limits = {
  ipPer10Min: number;
  ipPerDay: number;
  sessionTotal: number;
  globalRequestsPerMinute: number;
  globalTokensPerMinute: number;
  globalRequestsPerDay: number;
  globalTokensPerDay: number;
  maxTokensPerRequest: number;
};

const LIMIT_VARS: Record<keyof Limits, string> = {
  ipPer10Min: "IP_REQUESTS_PER_10_MIN",
  ipPerDay: "IP_REQUESTS_PER_DAY",
  sessionTotal: "SESSION_REQUESTS_TOTAL",
  globalRequestsPerMinute: "GLOBAL_REQUESTS_PER_MINUTE",
  globalTokensPerMinute: "GLOBAL_TOKENS_PER_MINUTE",
  globalRequestsPerDay: "GLOBAL_REQUESTS_PER_DAY",
  globalTokensPerDay: "GLOBAL_TOKENS_PER_DAY",
  maxTokensPerRequest: "MAX_TOKENS_PER_REQUEST",
};

/** Parses limit variables; any missing or invalid value returns null so the Worker fails closed. */
export function parseLimits(vars: Record<string, unknown>): Limits | null {
  const out = {} as Limits;
  for (const [field, name] of Object.entries(LIMIT_VARS) as [keyof Limits, string][]) {
    const raw = vars[name];
    const n = typeof raw === "string" && /^\d{1,9}$/.test(raw) ? Number(raw) : NaN;
    if (!Number.isSafeInteger(n) || n <= 0) return null;
    out[field] = n;
  }
  return out;
}

const MINUTE = 60_000;
const TEN_MINUTES = 10 * MINUTE;
const DAY = 24 * 60 * MINUTE;

export type Plan = {
  ip: { name: string; windows: WindowSpec[] };
  session: { name: string; windows: WindowSpec[] };
  global: { name: string; windows: WindowSpec[] };
};

/** Fixed UTC windows. Each counter expires shortly after its window ends. */
export function buildPlan(payload: ReservePayload, limits: Limits, now: number): Plan {
  const m = Math.floor(now / MINUTE);
  const tm = Math.floor(now / TEN_MINUTES);
  const d = Math.floor(now / DAY);
  return {
    ip: {
      name: `ip:${payload.ipKey}`,
      windows: [
        { key: `req:10m:${tm}`, limit: limits.ipPer10Min, cost: 1, ttlMs: 2 * TEN_MINUTES },
        { key: `req:day:${d}`, limit: limits.ipPerDay, cost: 1, ttlMs: 2 * DAY },
      ],
    },
    session: {
      name: `session:${payload.sessionId}`,
      windows: [{ key: "req:total", limit: limits.sessionTotal, cost: 1, ttlMs: DAY }],
    },
    global: {
      name: "global",
      windows: [
        { key: `req:min:${m}`, limit: limits.globalRequestsPerMinute, cost: 1, ttlMs: 5 * MINUTE },
        { key: `tok:min:${m}`, limit: limits.globalTokensPerMinute, cost: payload.tokens, ttlMs: 5 * MINUTE },
        { key: `req:day:${d}`, limit: limits.globalRequestsPerDay, cost: 1, ttlMs: 2 * DAY },
        { key: `tok:day:${d}`, limit: limits.globalTokensPerDay, cost: payload.tokens, ttlMs: 2 * DAY },
      ],
    },
  };
}
