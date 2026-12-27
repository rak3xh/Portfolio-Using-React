import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { MAX_RESERVATION_TOKENS, deriveGlobalCaps } from "@/lib/ai/budget";
import { isReservePayload, signBody, verifyReserveRequest, type ReservePayload } from "@/lib/ai/limiter-protocol";
import { buildPlan, parseLimits, tryConsume, type CounterStore } from "../../cloudflare/limiter/src/windows";

const secret = randomBytes(32).toString("hex");
const payload = (over: Partial<ReservePayload> = {}): ReservePayload => ({
  v: 1,
  ts: Date.now(),
  nonce: randomBytes(18).toString("base64url"),
  ipKey: randomBytes(16).toString("hex"),
  sessionId: randomBytes(18).toString("base64url"),
  tokens: 100,
  ...over,
});

function memoryStore(): CounterStore & { data: Map<string, number> } {
  const data = new Map<string, number>();
  return { data, get: (k) => data.get(k) ?? 0, add: (k, d) => void data.set(k, (data.get(k) ?? 0) + d) };
}

function wranglerVars(): Record<string, string> {
  const raw = readFileSync("cloudflare/limiter/wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, "");
  return JSON.parse(raw).vars;
}

test("signed requests verify; tampering, wrong key, staleness and junk fail", async () => {
  const body = JSON.stringify(payload());
  const sig = await signBody(secret, body);
  assert.equal((await verifyReserveRequest(secret, body, sig, Date.now())).ok, true);
  assert.equal((await verifyReserveRequest(secret, body.replace('"tokens":100', '"tokens":1'), sig, Date.now())).ok, false);
  assert.equal((await verifyReserveRequest(randomBytes(32).toString("hex"), body, sig, Date.now())).ok, false);
  assert.equal((await verifyReserveRequest(secret, body, null, Date.now())).ok, false);
  assert.deepEqual(await verifyReserveRequest(secret, body, sig, Date.now() + 120_000), { ok: false, reason: "stale" });
  assert.deepEqual(await verifyReserveRequest(secret, "x".repeat(3_000), sig, Date.now()), { ok: false, reason: "too_large" });
});

test("payload validation is strict", () => {
  assert.equal(isReservePayload(payload()), true);
  assert.equal(isReservePayload({ ...payload(), extra: 1 }), false);
  assert.equal(isReservePayload(payload({ tokens: 0 })), false);
  assert.equal(isReservePayload(payload({ ipKey: "203.0.113.9" })), false);
  assert.equal(isReservePayload(payload({ sessionId: "short" })), false);
});

test("tryConsume is all-or-nothing", () => {
  const store = memoryStore();
  const windows = [
    { key: "a", limit: 2, cost: 1, ttlMs: 1 },
    { key: "b", limit: 1, cost: 1, ttlMs: 1 },
  ];
  assert.deepEqual(tryConsume(store, windows, 0), { ok: true });
  assert.deepEqual(tryConsume(store, windows, 0), { ok: false, key: "b" });
  assert.equal(store.data.get("a"), 1, "window a must not be charged when b denies");
});

test("plan enforces per-IP 5/10 min and 20/day, session 15, global caps", () => {
  const limits = parseLimits(wranglerVars())!;
  const store = memoryStore();
  const p = payload();
  const plan = buildPlan(p, limits, Date.UTC(2026, 11, 28, 12, 0, 0));
  const results = Array.from({ length: 6 }, () => tryConsume(store, plan.ip.windows, 0).ok);
  assert.deepEqual(results, [true, true, true, true, true, false]);

  const sStore = memoryStore();
  const sResults = Array.from({ length: 16 }, () => tryConsume(sStore, plan.session.windows, 0).ok);
  assert.equal(sResults.filter(Boolean).length, 15);

  const gStore = memoryStore();
  const big = buildPlan(payload({ tokens: 4_500 }), limits, Date.UTC(2026, 11, 28, 12, 0, 0));
  assert.equal(tryConsume(gStore, big.global.windows, 0).ok, true);
  assert.equal(tryConsume(gStore, big.global.windows, 0).ok, false, "two 4,500-token requests exceed 6,400 tokens/minute");
});

test("missing or invalid limit variables make the Worker fail closed", () => {
  const vars = wranglerVars();
  assert.ok(parseLimits(vars));
  assert.equal(parseLimits({ ...vars, IP_REQUESTS_PER_DAY: undefined }), null);
  assert.equal(parseLimits({ ...vars, IP_REQUESTS_PER_DAY: "0" }), null);
  assert.equal(parseLimits({ ...vars, GLOBAL_REQUESTS_PER_DAY: "-5" }), null);
  assert.equal(parseLimits({ ...vars, GLOBAL_TOKENS_PER_DAY: "lots" }), null);
});

test("Worker limits match the derived free-plan budget and approved per-visitor limits", () => {
  const caps = deriveGlobalCaps();
  const v = wranglerVars();
  assert.equal(Number(v.GLOBAL_REQUESTS_PER_DAY), caps.requestsPerDay);
  assert.equal(Number(v.GLOBAL_TOKENS_PER_DAY), caps.tokensPerDay);
  assert.equal(Number(v.GLOBAL_REQUESTS_PER_MINUTE), caps.requestsPerMinute);
  assert.equal(Number(v.GLOBAL_TOKENS_PER_MINUTE), caps.tokensPerMinute);
  assert.equal(Number(v.MAX_TOKENS_PER_REQUEST), MAX_RESERVATION_TOKENS);
  assert.equal(v.IP_REQUESTS_PER_10_MIN, "5");
  assert.equal(v.IP_REQUESTS_PER_DAY, "20");
  assert.equal(v.SESSION_REQUESTS_TOTAL, "15");
  assert.equal(v.LIMITER_ENABLED, "true");
});

test("derived caps stay inside the free plan (≤ 80% of every Groq limit, ≤ owner cap of 40/day)", () => {
  const caps = deriveGlobalCaps();
  assert.ok(caps.requestsPerDay <= 40 && caps.requestsPerDay <= 80);
  assert.ok(caps.requestsPerDay * MAX_RESERVATION_TOKENS <= 160_000);
  assert.ok(caps.tokensPerMinute <= 6_400 && caps.requestsPerMinute <= 8);
  assert.equal(caps.requestsPerDay, 35);
});
