import assert from "node:assert/strict";
import { test } from "node:test";
import { handleAiRequest } from "@/lib/ai/handler";
import { GROQ_CHAT_URL } from "@/lib/ai/providers/groq";
import { aiRequest, deps, mockFetch, reservedPayload, testEnv, type MockOptions } from "./helpers";

async function run(body: unknown, opts: MockOptions = {}, envOver: Record<string, string | undefined> = {}, headers: Record<string, string> = {}) {
  const env = testEnv(envOver);
  const mock = mockFetch(env, opts);
  const logs: Record<string, unknown>[] = [];
  const res = await handleAiRequest(aiRequest(body, headers), deps(env, mock.fetch, logs));
  return { res, json: (await res.json()) as Record<string, unknown>, calls: mock.calls, logs, env };
}

const groqCalls = (calls: { url: string }[]) => calls.filter((c) => c.url === GROQ_CHAT_URL).length;

test("happy path: limiter reserved, model called once, validated answer and signed session returned", async () => {
  const { res, json, calls } = await run({ question: "What does Rakesh work on?" });
  assert.equal(res.status, 200);
  assert.equal(json.ok, true);
  assert.equal(json.source, "model");
  assert.match(String(json.answer), /Software Engineer/);
  assert.deepEqual((json.links as { id: string }[]).map((l) => l.id), ["page:experience"]);
  assert.match(String(json.session), /^v1\./);
  assert.equal(groqCalls(calls), 1);
  const reserve = reservedPayload(calls[0]);
  assert.ok(reserve.tokens > 700 && reserve.tokens <= 4_500, `reserved ${reserve.tokens}`);
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("conversation continues with the signed session (history sent to the model)", async () => {
  const env = testEnv();
  const m1 = mockFetch(env);
  const r1 = (await (await handleAiRequest(aiRequest({ question: "Tell me about the Discord bot" }), deps(env, m1.fetch))).json()) as Record<string, string>;
  const m2 = mockFetch(env);
  const r2 = await handleAiRequest(aiRequest({ question: "Which language?", session: r1.session }), deps(env, m2.fetch));
  assert.equal(r2.status, 200);
  const sent = m2.calls.find((c) => c.url === GROQ_CHAT_URL)!.body as { messages: { role: string; content: string }[] };
  assert.deepEqual(sent.messages.map((m) => m.role), ["system", "user", "assistant", "user"]);
});

test("kill switch: AI_ENABLED=false → 503 disabled, nothing called", async () => {
  const { res, json, calls } = await run({ question: "hi" }, {}, { AI_ENABLED: "false" });
  assert.equal(res.status, 503);
  assert.equal(json.error, "disabled");
  assert.equal(calls.length, 0);
});

test("misconfiguration (missing key / disallowed model) → 503, nothing called", async () => {
  for (const over of [{ GROQ_API_KEY: undefined }, { GROQ_MODEL: "some/paid-model" }, { AI_LIMITER_URL: undefined }]) {
    const { res, calls } = await run({ question: "hi" }, {}, over);
    assert.equal(res.status, 503);
    assert.equal(calls.length, 0);
  }
});

test("limiter unreachable, erroring or returning junk → fail closed (503), model never called", async () => {
  for (const limiter of ["throw", "error", "garbage"] as const) {
    const { res, json, calls } = await run({ question: "hi" }, { limiter });
    assert.equal(res.status, 503, limiter);
    assert.equal(json.error, "unavailable");
    assert.equal(groqCalls(calls), 0);
  }
});

test("limiter denials map to friendly errors and the model is never called", async () => {
  const cases = [
    ["deny-ip", 429, "rate_limited"],
    ["deny-session", 429, "rate_limited"],
    ["deny-global", 503, "resting"],
    ["deny-disabled", 503, "disabled"],
  ] as const;
  for (const [limiter, status, error] of cases) {
    const { res, json, calls } = await run({ question: "hi" }, { limiter });
    assert.equal(res.status, status, limiter);
    assert.equal(json.error, error);
    assert.equal(groqCalls(calls), 0);
  }
});

test("provider quota exhausted (429) → 503 resting; other failures → 503 unavailable; no retry, no fallback", async () => {
  const quota = await run({ question: "hi" }, { groq: { status: 429, body: { error: { message: "rate limit" } } } });
  assert.equal(quota.res.status, 503);
  assert.equal(quota.json.error, "resting");
  assert.equal(groqCalls(quota.calls), 1);
  for (const groq of [{ status: 500 }, { status: 401 }, { throws: true }, { body: { nonsense: true } }]) {
    const r = await run({ question: "hi" }, { groq });
    assert.equal(r.res.status, 503);
    assert.equal(r.json.error, "unavailable");
    assert.equal(groqCalls(r.calls), 1, "exactly one provider call, never a second provider");
    assert.ok(r.calls.every((c) => c.url === GROQ_CHAT_URL || c.url.startsWith("https://limiter.test")));
  }
});

test("request validation: method, origin, content type, size, JSON, fields", async () => {
  const env = testEnv();
  const { fetch } = mockFetch(env);
  const get = await handleAiRequest(new Request("http://localhost:3000/api/ai", { method: "GET" }), deps(env, fetch));
  assert.equal(get.status, 405);

  assert.equal((await run({ question: "hi" }, {}, {}, { origin: "https://evil.example" })).res.status, 403);
  assert.equal((await run({ question: "hi" }, {}, {}, { "content-type": "text/plain" })).res.status, 415);
  assert.equal((await run("{not json")).res.status, 400);
  assert.equal((await run([1, 2])).res.status, 400);
  assert.equal((await run({ question: "hi", admin: true })).res.status, 400);
  assert.equal((await run({ question: "" })).res.status, 400);
  assert.equal((await run({ question: 7 })).res.status, 400);
  assert.equal((await run({ question: "a".repeat(501) })).res.status, 413);
  assert.equal((await run({ question: "x".repeat(20_000) })).res.status, 413);
  assert.equal((await run({ question: "hi", session: "v1.forged.token" })).res.status, 400);
});

test("suggestions are answered from the FAQ without the limiter or the model", async () => {
  const { res, json, calls } = await run({ suggestion: "projects" });
  assert.equal(res.status, 200);
  assert.equal(json.source, "faq");
  assert.ok((json.links as unknown[]).length > 0);
  assert.equal(calls.length, 0);
  assert.equal((await run({ suggestion: "nope" })).res.status, 400);
});

test("logs never contain the visitor's message, IPs or credentials", async () => {
  const secretQuestion = "My phone number is 98765 43210, what does Rakesh build?";
  const { logs, env } = await run({ question: secretQuestion }, {}, { VERCEL: "1" }, { "x-vercel-forwarded-for": "203.0.113.77" });
  const text = JSON.stringify(logs);
  assert.ok(logs.length > 0);
  assert.doesNotMatch(text, /98765|phone|203\.0\.113\.77/);
  assert.ok(!text.includes(env.GROQ_API_KEY!) && !text.includes(env.AI_SESSION_SECRET!) && !text.includes(env.AI_LIMITER_SECRET!));
});

test("on Vercel without a trusted client IP header → fail closed", async () => {
  const { res, calls } = await run({ question: "hi" }, {}, { VERCEL: "1" });
  assert.equal(res.status, 503);
  assert.equal(calls.length, 0);
});

test("the API key is sent only to Groq, never to the limiter or the browser", async () => {
  const { json, calls, env } = await run({ question: "hi" });
  const limiterCall = calls.find((c) => c.url.startsWith("https://limiter.test"))!;
  assert.ok(!JSON.stringify(limiterCall).includes(env.GROQ_API_KEY!));
  assert.ok(!JSON.stringify(json).includes(env.GROQ_API_KEY!));
  const groq = calls.find((c) => c.url === GROQ_CHAT_URL)!;
  assert.equal(new Headers(groq.init.headers).get("authorization"), `Bearer ${env.GROQ_API_KEY}`);
});
