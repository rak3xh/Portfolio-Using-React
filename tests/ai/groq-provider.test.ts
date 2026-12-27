import assert from "node:assert/strict";
import { test } from "node:test";
import { GROQ_FREE_MODELS, loadConfig } from "@/lib/ai/config";
import { GROQ_CHAT_URL, buildGroqBody, createGroqProvider } from "@/lib/ai/providers/groq";
import type { GenerateRequest } from "@/lib/ai/provider";
import { groqOk, testEnv } from "./helpers";

const req: GenerateRequest = { system: "S", turns: [{ role: "user", content: "hi" }], maxOutputTokens: 700, temperature: 0.3, timeoutMs: 5_000 };

function provider(respond: () => Response | Promise<Response>, model = "openai/gpt-oss-120b") {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (url: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    return respond();
  }) as typeof fetch;
  return { p: createGroqProvider({ apiKey: "test-only-not-a-real-key-000000", model, fetchImpl }), calls };
}

test("request body: fixed model, no tools, low reasoning effort, reasoning excluded, non-streaming", () => {
  const body = buildGroqBody("openai/gpt-oss-120b", req);
  assert.equal(body.model, "openai/gpt-oss-120b");
  assert.equal(body.stream, false);
  assert.equal(body.max_completion_tokens, 700);
  assert.equal(body.reasoning_effort, "low");
  assert.equal(body.include_reasoning, false);
  assert.equal("tools" in body, false);
  assert.equal("tool_choice" in body, false);
  assert.equal(buildGroqBody("qwen/qwen3.8-27b", req).reasoning_format, "hidden");
});

test("calls only the fixed Groq endpoint with bearer auth and refuses redirects", async () => {
  const { p, calls } = provider(() => Response.json(groqOk("Hello")));
  const r = await p.generate(req);
  assert.deepEqual(r.ok && r.text, "Hello");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, GROQ_CHAT_URL);
  assert.equal(calls[0].init.redirect, "error");
  assert.match(String(new Headers(calls[0].init.headers).get("authorization")), /^Bearer /);
});

test("error mapping: 429 → rate_limited, 401/403 → auth, 4xx → bad_request, 5xx/498 → unavailable", async () => {
  const cases: [number, string][] = [
    [429, "rate_limited"],
    [401, "auth"],
    [403, "auth"],
    [400, "bad_request"],
    [413, "bad_request"],
    [422, "bad_request"],
    [498, "unavailable"],
    [500, "unavailable"],
    [503, "unavailable"],
  ];
  for (const [status, kind] of cases) {
    const { p } = provider(() => Response.json({ error: { message: "x" } }, { status }));
    const r = await p.generate(req);
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.kind, kind, String(status));
  }
});

test("network failure → unavailable; malformed body → bad_response", async () => {
  const net = provider(() => {
    throw new TypeError("fetch failed");
  });
  const a = await net.p.generate(req);
  assert.equal(!a.ok && a.kind, "unavailable");
  const bad = provider(() => new Response("not json", { status: 200 }));
  const b = await bad.p.generate(req);
  assert.equal(!b.ok && b.kind, "bad_response");
  const shape = provider(() => Response.json({ choices: [] }));
  const c = await shape.p.generate(req);
  assert.equal(!c.ok && c.kind, "bad_response");
});

test("responses showing tool activity are rejected", async () => {
  const tc = provider(() => Response.json(groqOk("x", { tool_calls: [{ id: "1", type: "function", function: { name: "f", arguments: "{}" } }] })));
  const a = await tc.p.generate(req);
  assert.equal(!a.ok && a.kind, "bad_response");
  const ex = provider(() => Response.json(groqOk("x", { executed_tools: [{ type: "browser_search" }] })));
  const b = await ex.p.generate(req);
  assert.equal(!b.ok && b.kind, "bad_response");
});

test("a model outside the free-plan allowlist is never called", async () => {
  const { p, calls } = provider(() => Response.json(groqOk("x")), "some/paid-model");
  const r = await p.generate(req);
  assert.equal(r.ok, false);
  assert.equal(calls.length, 0);
});

test("config: only allowlisted free models, strong distinct secrets, https limiter", () => {
  assert.deepEqual(Object.keys(GROQ_FREE_MODELS).sort(), ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"]);
  assert.equal(loadConfig(testEnv()).ok, true);
  assert.equal(loadConfig(testEnv({ AI_ENABLED: "false" })).ok, false);
  assert.equal(loadConfig(testEnv({ AI_ENABLED: undefined })).ok, false);
  assert.equal(loadConfig(testEnv({ GROQ_MODEL: "llama-3.3-70b-versatile" })).ok, false);
  assert.equal(loadConfig(testEnv({ AI_PROVIDER: "openai" })).ok, false);
  assert.equal(loadConfig(testEnv({ GROQ_API_KEY: "" })).ok, false);
  assert.equal(loadConfig(testEnv({ AI_SESSION_SECRET: "short" })).ok, false);
  const same = testEnv();
  assert.equal(loadConfig({ ...same, AI_LIMITER_SECRET: same.AI_SESSION_SECRET }).ok, false);
  assert.equal(loadConfig(testEnv({ AI_LIMITER_URL: "http://limiter.example" })).ok, false);
  assert.equal(loadConfig(testEnv({ AI_LIMITER_URL: "http://127.0.0.1:8799" })).ok, true);
  assert.equal(loadConfig(testEnv({ AI_LIMITER_URL: "http://127.0.0.1:8799", NODE_ENV: "production" })).ok, false);
});
