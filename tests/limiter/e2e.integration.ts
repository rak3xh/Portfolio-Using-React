/**
 * End-to-end check: the real API handler talking to the REAL local limiter
 * Worker (wrangler dev, offline), with ONLY the Groq call mocked, so no
 * provider quota is used. Proves the Vercel-side signing matches the Worker
 * and that limits surface as the right visitor-facing errors.
 *
 *   node --import ./tests/setup/register.mjs tests/limiter/e2e.integration.ts
 *
 * Requires the local Worker on 127.0.0.1:8799 started with default limits
 * and fresh state. The secret is read from cloudflare/limiter/.dev.vars and
 * never printed.
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { handleAiRequest } from "@/lib/ai/handler";
import { GROQ_CHAT_URL } from "@/lib/ai/providers/groq";
import { aiRequest, groqOk } from "../ai/helpers";

const limiterSecret = /LIMITER_SECRET="([^"]+)"/.exec(readFileSync("cloudflare/limiter/.dev.vars", "utf8"))?.[1];
assert.ok(limiterSecret);

const env = {
  NODE_ENV: "development",
  AI_ENABLED: "true",
  GROQ_API_KEY: "test-only-not-a-real-key-000000",
  GROQ_MODEL: "openai/gpt-oss-120b",
  AI_SESSION_SECRET: randomBytes(32).toString("hex"),
  AI_LIMITER_SECRET: limiterSecret,
  AI_LIMITER_URL: "http://127.0.0.1:8799",
};

let groqCalls = 0;
const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  if (url === GROQ_CHAT_URL) {
    groqCalls++;
    return Response.json(groqOk("Rakesh is a Software Engineer. See [[page:work]]."));
  }
  if (url.startsWith("http://127.0.0.1:8799/")) return fetch(input, init); // the real local Worker
  throw new Error(`blocked unexpected fetch to ${url}`);
}) as typeof fetch;

const deps = { env, fetch: fetchImpl, now: () => Date.now(), log: () => {} };

// Wait for a fresh minute so per-minute windows start empty.
await new Promise((r) => setTimeout(r, 60_000 - (Date.now() % 60_000) + 250));

const statuses: number[] = [];
const errors: unknown[] = [];
for (let i = 0; i < 6; i++) {
  const res = await handleAiRequest(aiRequest({ question: `What has Rakesh built? (${i})` }), deps);
  statuses.push(res.status);
  errors.push(((await res.json()) as { error?: string }).error ?? null);
}

// Each request reserves ~2,100 tokens (prompt + 700 completion allowance), so the
// 6,400 tokens/minute global cap admits ~3 per minute; later requests in the same
// minute get "resting" (503). Local runs share one IP bucket, so the 6th request
// hits the per-IP limit of 5 / 10 min (IP counters are charged before the global
// check: a conservative over-count, never an under-count).
const answered = statuses.filter((s) => s === 200).length;
assert.ok(answered >= 1 && answered <= 3, `answered ${answered}`);
assert.deepEqual(statuses.slice(0, answered), Array(answered).fill(200));
for (let i = answered; i < 5; i++) assert.deepEqual([statuses[i], errors[i]], [503, "resting"]);
assert.deepEqual([statuses[5], errors[5]], [429, "rate_limited"]);
assert.equal(groqCalls, answered, "the model is called only for admitted requests");
console.log(`ok - real handler + real local limiter: ${answered} answered, then "resting" (tokens/minute), 6th rate-limited per IP; model called ${groqCalls} times`);

const wrongSecret = await handleAiRequest(aiRequest({ question: "hi" }), {
  ...deps,
  env: { ...env, AI_LIMITER_SECRET: randomBytes(32).toString("hex") },
});
assert.equal(wrongSecret.status, 503);
console.log("ok - wrong limiter secret: Worker rejects the signature, handler fails closed (503)");

const down = await handleAiRequest(aiRequest({ question: "hi" }), { ...deps, env: { ...env, AI_LIMITER_URL: "http://127.0.0.1:8798" } });
assert.equal(down.status, 503);
console.log("ok - limiter unreachable: handler fails closed (503)");
assert.equal(groqCalls, answered);
console.log("# 3 passed; model calls only for admitted requests");
