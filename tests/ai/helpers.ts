import { randomBytes } from "node:crypto";
import { GROQ_CHAT_URL } from "@/lib/ai/providers/groq";
import { RESERVE_PATH, SIGNATURE_HEADER, verifyReserveRequest, type ReservePayload } from "@/lib/ai/limiter-protocol";
import { PROHIBITED_NAME_PATTERNS_B64 } from "@/lib/ai/prohibited";
import type { HandlerDeps } from "@/lib/ai/handler";

/** Fresh, obviously fake configuration for every test (never real credentials). */
export function testEnv(over: Record<string, string | undefined> = {}): Record<string, string | undefined> {
  return {
    NODE_ENV: "test",
    AI_ENABLED: "true",
    AI_PROVIDER: "groq",
    GROQ_API_KEY: "test-only-not-a-real-key-000000",
    GROQ_MODEL: "openai/gpt-oss-120b",
    AI_SESSION_SECRET: randomBytes(32).toString("hex"),
    AI_LIMITER_SECRET: randomBytes(32).toString("hex"),
    AI_LIMITER_URL: "https://limiter.test",
    ...over,
  };
}

/** A résumé-only phrase, assembled at runtime so the literal never appears in source. */
export const RESUME_ONLY_SAMPLE = ["Pat", "on", "the", "Back"].join(" ");

/** Credential-shaped test strings, assembled at runtime so source never contains them. */
export const FAKE_GROQ_KEY = "gsk" + "_" + "Ab1".repeat(12);
export const FAKE_PRIVATE_KEY_HEADER = "-----BEGIN RSA " + "PRIVATE KEY-----";

/** A sample confidential name, decoded at runtime so it never appears in source. */
export function sampleProhibitedName(): string {
  return Buffer.from(PROHIBITED_NAME_PATTERNS_B64[1], "base64").toString("utf8");
}

export type Call = { url: string; init: RequestInit; body: unknown };

export type MockOptions = {
  limiter?: "allow" | "deny-ip" | "deny-session" | "deny-global" | "deny-disabled" | "error" | "throw" | "garbage";
  groq?: { status?: number; body?: unknown; text?: string; throws?: boolean };
};

export function groqOk(text: string, extra: Record<string, unknown> = {}) {
  return {
    id: "chatcmpl-test",
    object: "chat.completion",
    model: "openai/gpt-oss-120b",
    choices: [{ index: 0, message: { role: "assistant", content: text, ...extra }, finish_reason: "stop" }],
    usage: { prompt_tokens: 900, completion_tokens: 150, total_tokens: 1050 },
  };
}

/** Mock fetch: verifies limiter signatures like the real Worker, and fakes Groq. */
export function mockFetch(env: Record<string, string | undefined>, opts: MockOptions = {}) {
  const calls: Call[] = [];
  const fn = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    const bodyText = typeof init.body === "string" ? init.body : "";
    let body: unknown = null;
    try {
      body = JSON.parse(bodyText);
    } catch {
      body = bodyText;
    }
    calls.push({ url, init, body });

    if (url === `${env.AI_LIMITER_URL}${RESERVE_PATH}`) {
      const headers = new Headers(init.headers);
      const verified = await verifyReserveRequest(env.AI_LIMITER_SECRET!, bodyText, headers.get(SIGNATURE_HEADER), Date.now());
      if (!verified.ok) return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
      switch (opts.limiter ?? "allow") {
        case "allow":
          return Response.json({ ok: true });
        case "deny-ip":
          return Response.json({ ok: false, scope: "ip" }, { status: 429 });
        case "deny-session":
          return Response.json({ ok: false, scope: "session" }, { status: 429 });
        case "deny-global":
          return Response.json({ ok: false, scope: "global" }, { status: 429 });
        case "deny-disabled":
          return Response.json({ ok: false, scope: "disabled" }, { status: 429 });
        case "error":
          return Response.json({ ok: false, error: "limiter_error" }, { status: 503 });
        case "garbage":
          return new Response("<html>oops</html>", { status: 200 });
        case "throw":
          throw new TypeError("fetch failed");
      }
    }

    if (url === GROQ_CHAT_URL) {
      const g = opts.groq ?? {};
      if (g.throws) throw new TypeError("fetch failed");
      const status = g.status ?? 200;
      const payload = g.body ?? groqOk(g.text ?? "Rakesh is a Software Engineer in Bengaluru. See [[page:experience]].");
      return Response.json(payload, { status });
    }

    throw new Error(`unexpected fetch to ${url}`);
  }) as typeof fetch;
  return { fetch: fn, calls };
}

export function deps(env: Record<string, string | undefined>, fetchImpl: typeof fetch, logs: Record<string, unknown>[] = []): HandlerDeps {
  return { env, fetch: fetchImpl, now: () => Date.now(), log: (e) => logs.push(e) };
}

export function aiRequest(body: unknown, headers: Record<string, string> = {}): Request {
  const text = typeof body === "string" ? body : JSON.stringify(body);
  return new Request("http://localhost:3000/api/ai", {
    method: "POST",
    headers: { "content-type": "application/json", host: "localhost:3000", origin: "http://localhost:3000", ...headers },
    body: text,
  });
}

export function reservedPayload(call: Call): ReservePayload {
  return call.body as ReservePayload;
}
