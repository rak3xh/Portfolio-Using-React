import { DurableObject } from "cloudflare:workers";
import { isStrongSecret } from "../../../lib/ai/crypto";
import {
  MAX_BODY_BYTES,
  MAX_CLOCK_SKEW_MS,
  RESERVE_PATH,
  SIGNATURE_HEADER,
  verifyReserveRequest,
  type DenyScope,
} from "../../../lib/ai/limiter-protocol";
import { buildPlan, parseLimits, tryConsume, type ConsumeResult, type CounterStore, type WindowSpec } from "./windows";

/**
 * RAK3XH AI rate limiter: a Cloudflare Worker (Workers Free plan) with a
 * SQLite-backed Durable Object. Each limiter object has a single active
 * instance and runs its check-and-increment inside a synchronous storage
 * transaction, so counts are exact under concurrency.
 *
 * Objects: one per IP key ("ip:<hash>"), one per session
 * ("session:<id>"), and one global object. Everything fails closed: bad
 * signature → 401, misconfiguration or storage error → 503, which the
 * Vercel side treats as "do not call the model".
 */

export interface Env {
  LIMITER: DurableObjectNamespace<RateLimiter>;
  LIMITER_SECRET: string;
  LIMITER_ENABLED: string;
  [key: string]: unknown;
}

type LimiterResult = ConsumeResult | { ok: false; key: "replay" };

export class RateLimiter extends DurableObject<Env> {
  private readonly sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(
      `CREATE TABLE IF NOT EXISTS counters (key TEXT PRIMARY KEY, value INTEGER NOT NULL, expires_at INTEGER NOT NULL);
       CREATE TABLE IF NOT EXISTS nonces (nonce TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);`,
    );
  }

  consume(windows: WindowSpec[], now: number, nonce?: string): LimiterResult {
    return this.ctx.storage.transactionSync((): LimiterResult => {
      this.sql.exec("DELETE FROM counters WHERE expires_at <= ?", now);
      if (nonce) {
        this.sql.exec("DELETE FROM nonces WHERE expires_at <= ?", now);
        if (this.sql.exec("SELECT 1 AS seen FROM nonces WHERE nonce = ?", nonce).toArray().length > 0) {
          return { ok: false, key: "replay" };
        }
        this.sql.exec("INSERT INTO nonces (nonce, expires_at) VALUES (?, ?)", nonce, now + 2 * MAX_CLOCK_SKEW_MS);
      }
      const store: CounterStore = {
        get: (key) => {
          const row = this.sql.exec("SELECT value FROM counters WHERE key = ?", key).toArray()[0];
          return row ? Number(row.value) : 0;
        },
        add: (key, delta, expiresAt) => {
          this.sql.exec(
            `INSERT INTO counters (key, value, expires_at) VALUES (?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET value = value + excluded.value, expires_at = MAX(expires_at, excluded.expires_at)`,
            key,
            delta,
            expiresAt,
          );
        },
      };
      return tryConsume(store, windows, now);
    });
  }
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

const deny = (scope: DenyScope) => json(429, { ok: false, scope });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== RESERVE_PATH) return json(404, { ok: false, error: "not_found" });
    if (request.method !== "POST") return json(405, { ok: false, error: "method_not_allowed" });

    // Misconfiguration fails closed.
    const limits = parseLimits(env);
    if (!isStrongSecret(env.LIMITER_SECRET) || !limits) return json(503, { ok: false, error: "misconfigured" });

    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return json(413, { ok: false, error: "too_large" });
    const body = await request.text();
    const now = Date.now();
    const verified = await verifyReserveRequest(env.LIMITER_SECRET, body, request.headers.get(SIGNATURE_HEADER), now);
    if (!verified.ok) return json(401, { ok: false, error: "unauthorized" });

    // Kill switch (a Worker variable, editable in the Cloudflare dashboard without a code change).
    if (env.LIMITER_ENABLED !== "true") return deny("disabled");

    const payload = verified.payload;
    if (payload.tokens > limits.maxTokensPerRequest) return deny("global");
    const plan = buildPlan(payload, limits, now);

    try {
      const ip = await env.LIMITER.getByName(plan.ip.name).consume(plan.ip.windows, now, payload.nonce);
      if (!ip.ok) return ip.key === "replay" ? json(401, { ok: false, error: "unauthorized" }) : deny("ip");

      const session = await env.LIMITER.getByName(plan.session.name).consume(plan.session.windows, now);
      if (!session.ok) return deny("session");

      const global = await env.LIMITER.getByName(plan.global.name).consume(plan.global.windows, now);
      if (!global.ok) return deny("global");

      return json(200, { ok: true });
    } catch {
      // Includes free-plan limits being exceeded: fail closed.
      return json(503, { ok: false, error: "limiter_error" });
    }
  },
} satisfies ExportedHandler<Env>;
