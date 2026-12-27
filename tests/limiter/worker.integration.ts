/**
 * Integration test against a LOCAL limiter Worker (`npm run dev` in
 * cloudflare/limiter, which uses Wrangler's offline runtime: no account,
 * no network, no quota). Not part of `npm test`; run it manually:
 *
 *   PHASE=default   node --import ./tests/setup/register.mjs tests/limiter/worker.integration.ts
 *   PHASE=relaxed   (Worker started with high global limits)
 *   PHASE=disabled  (Worker started with LIMITER_ENABLED=false)
 *
 * The secret is read from cloudflare/limiter/.dev.vars and never printed.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { RESERVE_PATH, SIGNATURE_HEADER, signBody, type ReservePayload } from "@/lib/ai/limiter-protocol";

const BASE = process.env.LIMITER_URL ?? "http://127.0.0.1:8799";
const PHASE = process.env.PHASE ?? "default";
const secret = /LIMITER_SECRET="([^"]+)"/.exec(readFileSync("cloudflare/limiter/.dev.vars", "utf8"))?.[1];
assert.ok(secret, "LIMITER_SECRET missing from .dev.vars");

const hex = (n: number) => randomBytes(n).toString("hex");
const id = () => randomBytes(18).toString("base64url");

function payload(over: Partial<ReservePayload> = {}): ReservePayload {
  return { v: 1, ts: Date.now(), nonce: id(), ipKey: hex(16), sessionId: id(), tokens: 10, ...over };
}

async function send(p: ReservePayload | string, opts: { sign?: boolean; signature?: string } = {}) {
  const body = typeof p === "string" ? p : JSON.stringify(p);
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (opts.signature) headers[SIGNATURE_HEADER] = opts.signature;
  else if (opts.sign !== false) headers[SIGNATURE_HEADER] = await signBody(secret!, body);
  const res = await fetch(BASE + RESERVE_PATH, { method: "POST", headers, body });
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

/** Waits until the next UTC minute begins, so per-minute windows start empty. */
async function waitForFreshMinute() {
  const ms = 60_000 - (Date.now() % 60_000);
  await new Promise((r) => setTimeout(r, ms + 250));
}

const results: string[] = [];
const pass = (name: string) => results.push(`ok - ${name}`);

if (PHASE === "default") {
  // Authentication and replay protection.
  assert.equal((await send(payload(), { sign: false })).status, 401);
  pass("unsigned request rejected (401)");
  assert.equal((await send(payload(), { signature: "AAAA" })).status, 401);
  pass("bad signature rejected (401)");
  assert.equal((await send(payload({ ts: Date.now() - 5 * 60_000 }))).status, 401);
  pass("stale timestamp rejected (401)");
  assert.equal((await send('{"v":1}')).status, 401);
  pass("malformed payload rejected (401)");

  await waitForFreshMinute();

  // Concurrency: 30 parallel requests, distinct IPs and sessions → exactly 8 (global per minute).
  const burst = await Promise.all(Array.from({ length: 30 }, () => send(payload())));
  const allowed = burst.filter((r) => r.status === 200).length;
  const deniedGlobal = burst.filter((r) => r.status === 429 && r.body.scope === "global").length;
  assert.equal(allowed, 8, `expected exactly 8 allowed, got ${allowed}`);
  assert.equal(deniedGlobal, 22);
  pass("30 concurrent requests: exactly 8 allowed, 22 denied with scope=global");

  // Replay: an identical signed body is accepted at most once.
  await waitForFreshMinute();
  const once = payload();
  const body = JSON.stringify(once);
  const first = await send(body);
  const replay = await send(body);
  assert.equal(first.status, 200);
  assert.equal(replay.status, 401);
  pass("replayed request rejected (401)");

  // Per-IP: 5 per 10 minutes. (Same minute: 1 + 5 global so far.)
  const ip = hex(16);
  const ipRuns = [];
  for (let i = 0; i < 6; i++) ipRuns.push(await send(payload({ ipKey: ip })));
  assert.deepEqual(
    ipRuns.map((r) => r.status),
    [200, 200, 200, 200, 200, 429],
  );
  assert.equal(ipRuns[5].body.scope, "ip");
  pass("same IP: 5 allowed, 6th denied with scope=ip");

  // Tokens per minute (6,400) and per-request maximum (4,500).
  await waitForFreshMinute();
  assert.equal((await send(payload({ tokens: 5_000 }))).body.scope, "global");
  pass("request above MAX_TOKENS_PER_REQUEST denied (scope=global)");
  assert.equal((await send(payload({ tokens: 4_500 }))).status, 200);
  const overTokens = await send(payload({ tokens: 4_500 }));
  assert.equal(overTokens.status, 429);
  assert.equal(overTokens.body.scope, "global");
  pass("second 4,500-token request in a minute denied (tokens per minute)");
}

if (PHASE === "relaxed") {
  // Started with high global limits so session and per-IP atomicity can be isolated.
  const sid = id();
  const runs = [];
  for (let i = 0; i < 16; i++) runs.push(await send(payload({ sessionId: sid })));
  assert.equal(runs.filter((r) => r.status === 200).length, 15);
  assert.equal(runs[15].body.scope, "session");
  pass("same session: 15 allowed, 16th denied with scope=session");

  const ip = hex(16);
  const parallel = await Promise.all(Array.from({ length: 20 }, () => send(payload({ ipKey: ip }))));
  assert.equal(parallel.filter((r) => r.status === 200).length, 5);
  pass("20 concurrent requests from one IP: exactly 5 allowed");
}

if (PHASE === "disabled") {
  const r = await send(payload());
  assert.equal(r.status, 429);
  assert.equal(r.body.scope, "disabled");
  pass("kill switch LIMITER_ENABLED=false denies everything (scope=disabled)");
  assert.equal((await send(payload(), { sign: false })).status, 401);
  pass("unsigned request still rejected while disabled");
}

console.log(`# phase: ${PHASE}\n${results.join("\n")}\n# ${results.length} passed`);
