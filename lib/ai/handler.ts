import { SUGGESTIONS } from "@/content/ai/faq";
import type { AllowedLink } from "@/content/ai/links";
import { LINKS_BY_ID } from "@/content/ai/links";
import { MAX_RESERVATION_TOKENS, estimatePromptTokens, reservationTokens } from "@/lib/ai/budget";
import { clientIpBucket, ipKey } from "@/lib/ai/client-ip";
import { GENERATION, REQUEST_LIMITS, loadConfig } from "@/lib/ai/config";
import { hmacSha256, toHex } from "@/lib/ai/crypto";
import { PREFILTER_REPLY, SAFE_FALLBACK_ANSWER, isObviousAttack, normaliseQuestion, sanitiseForPrompt, validateAnswer } from "@/lib/ai/guard";
import { renderKnowledge, selectKnowledge } from "@/lib/ai/knowledge";
import { reserve } from "@/lib/ai/limiter-client";
import { createProvider, type ChatTurn } from "@/lib/ai/provider";
import { appendTurn, decodeSession, encodeSession, newSession, type Session } from "@/lib/ai/session";
import { buildSystemPrompt } from "@/lib/ai/system-prompt";

/**
 * POST /api/ai request handling, kept framework-free so it can be tested
 * with mocked fetch. Order: kill switch → config → origin → shape →
 * validation → session → pre-filter → limiter (fail closed) → model →
 * complete-response validation → signed session. Visitor messages, IPs
 * and credentials are never logged.
 */

export type HandlerDeps = {
  env: Record<string, string | undefined>;
  fetch: typeof fetch;
  now: () => number;
  log: (event: Record<string, unknown>) => void;
};

type ErrorCode =
  | "disabled"
  | "unavailable"
  | "resting"
  | "rate_limited"
  | "forbidden"
  | "unsupported_media_type"
  | "too_large"
  | "invalid_json"
  | "invalid_request"
  | "invalid_session"
  | "method_not_allowed";

const MESSAGES: Record<ErrorCode, string> = {
  disabled: "RAK3XH AI is offline right now. You can still explore the portfolio or use the contact form.",
  unavailable: "RAK3XH AI is temporarily unavailable. Please try again later, or use the contact form.",
  resting: "RAK3XH AI is resting after a busy day. Please try again later, or use the contact form.",
  rate_limited: "You've reached the message limit for now. Please try again a little later.",
  forbidden: "This request is not allowed.",
  unsupported_media_type: "Requests must be JSON.",
  too_large: "That message is too long.",
  invalid_json: "The request could not be read.",
  invalid_request: "Please send a question of up to 500 characters.",
  invalid_session: "Your conversation expired. Please start again.",
  method_not_allowed: "Method not allowed.",
};

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function fail(status: number, error: ErrorCode, extra?: Record<string, unknown>): Response {
  return json(status, { ok: false, error, message: MESSAGES[error], ...extra });
}

function linksFor(ids: readonly string[]): AllowedLink[] {
  return ids.map((id) => LINKS_BY_ID.get(id)).filter((l): l is AllowedLink => !!l);
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser client; every other check still applies
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

async function canaryFor(secret: string): Promise<string> {
  return `rxc-${toHex(await hmacSha256(secret, "rak3xh-ai/canary/v1")).slice(0, 20)}`;
}

export async function handleAiRequest(req: Request, deps: HandlerDeps): Promise<Response> {
  const started = deps.now();
  const log = (outcome: string, extra: Record<string, unknown> = {}) =>
    deps.log({ evt: "rak3xh_ai", outcome, ms: deps.now() - started, ...extra });

  if (req.method !== "POST") return fail(405, "method_not_allowed");

  // 1. Kill switch and configuration (fail closed).
  const loaded = loadConfig(deps.env);
  if (!loaded.ok) {
    log(loaded.reason, loaded.reason === "misconfigured" ? { detail: loaded.detail } : {});
    return fail(503, loaded.reason === "disabled" ? "disabled" : "unavailable");
  }
  const config = loaded.config;

  // 2. Request shape.
  if (!sameOrigin(req)) return fail(403, "forbidden");
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return fail(415, "unsupported_media_type");
  if (Number(req.headers.get("content-length") ?? 0) > REQUEST_LIMITS.maxBodyBytes) return fail(413, "too_large");

  let raw: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > REQUEST_LIMITS.maxBodyBytes) return fail(413, "too_large");
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    raw = parsed as Record<string, unknown>;
  } catch {
    return fail(400, "invalid_json");
  }

  const allowedKeys = new Set(["question", "suggestion", "session"]);
  if (Object.keys(raw).some((k) => !allowedKeys.has(k))) return fail(400, "invalid_request");

  // 3. Session (signed, expiring). Invalid signatures are rejected; expired sessions restart.
  const now = deps.now();
  let session: Session = newSession(now);
  if (raw.session !== undefined) {
    if (typeof raw.session !== "string") return fail(400, "invalid_session");
    const decoded = await decodeSession(raw.session, config.sessionSecret, now);
    if (decoded.ok) session = decoded.session;
    else if (decoded.reason !== "expired") return fail(400, "invalid_session");
  }

  // 4. Suggestion chips: pre-written answers, no model call, no quota.
  if (raw.suggestion !== undefined) {
    if (raw.question !== undefined) return fail(400, "invalid_request");
    const s = SUGGESTIONS.find((x) => x.id === raw.suggestion);
    if (!s) return fail(400, "invalid_request");
    log("suggestion");
    // Recorded in the signed session so a follow-up question has context.
    const withTurn = appendTurn(session, s.label, s.answer);
    return json(200, { ok: true, source: "faq", answer: s.answer, links: linksFor(s.links), session: await encodeSession(withTurn, config.sessionSecret) });
  }

  const q = normaliseQuestion(raw.question);
  if (!q.ok) return fail(q.reason === "too_long" ? 413 : 400, q.reason === "too_long" ? "too_large" : "invalid_request");
  const question = q.question;

  // 5. Zero-cost pre-filter for obvious extraction / jailbreak attempts.
  if (isObviousAttack(question)) {
    log("prefiltered");
    return json(200, { ok: true, source: "guard", answer: PREFILTER_REPLY, links: [], session: await encodeSession(session, config.sessionSecret) });
  }

  // 6. Trusted client identity (fail closed if Vercel did not provide one).
  const ip = clientIpBucket(req.headers, deps.env);
  if (!ip.ok) {
    log("no_client_ip");
    return fail(503, "unavailable");
  }

  // 7. Prompt assembly within the token budget (oldest history dropped first).
  const canary = await canaryFor(config.sessionSecret);
  const system = buildSystemPrompt({ knowledge: renderKnowledge(selectKnowledge(question)), canary });
  const current: ChatTurn = { role: "user", content: sanitiseForPrompt(question) };
  let history = session.turns;
  const buildTurns = (): ChatTurn[] => [
    ...history.flatMap<ChatTurn>((t) => [
      { role: "user", content: sanitiseForPrompt(t.q) },
      { role: "assistant", content: t.a },
    ]),
    current,
  ];
  let turns = buildTurns();
  let tokens = reservationTokens(estimatePromptTokens({ system, turns }));
  while (tokens > MAX_RESERVATION_TOKENS && history.length > 0) {
    history = history.slice(1);
    turns = buildTurns();
    tokens = reservationTokens(estimatePromptTokens({ system, turns }));
  }
  if (tokens > MAX_RESERVATION_TOKENS) return fail(413, "too_large");

  // 8. Shared limiter: per IP, per session, global. Unreachable → fail closed.
  const reservation = await reserve(
    {
      url: config.limiterUrl,
      secret: config.limiterSecret,
      ipKey: await ipKey(ip.bucket, config.sessionSecret),
      sessionId: session.sid,
      tokens,
      now,
    },
    deps.fetch,
  );
  if (reservation.kind === "error") {
    log("limiter_unavailable");
    return fail(503, "unavailable");
  }
  if (reservation.kind === "denied") {
    log("limited", { scope: reservation.scope });
    if (reservation.scope === "global") return fail(503, "resting");
    if (reservation.scope === "disabled") return fail(503, "disabled");
    return fail(429, "rate_limited");
  }

  // 9. One free provider, no fallback.
  const provider = createProvider(config, deps.fetch);
  const result = await provider.generate({
    system,
    turns,
    maxOutputTokens: GENERATION.maxCompletionTokens,
    temperature: GENERATION.temperature,
    timeoutMs: GENERATION.providerTimeoutMs,
  });
  if (!result.ok) {
    log("provider_error", { kind: result.kind, status: result.status ?? null, model: provider.model });
    return fail(503, result.kind === "rate_limited" ? "resting" : "unavailable");
  }

  // 10. Complete-response validation before anything is returned.
  const checked = validateAnswer(result.text, { canary });
  const usage = result.usage;
  if (!checked.ok) {
    log("answer_blocked", { reason: checked.reason, model: provider.model, finish: result.finishReason, usage });
    const fallback = validateAnswer(SAFE_FALLBACK_ANSWER, { canary });
    return json(200, {
      ok: true,
      source: "guard",
      answer: fallback.ok ? fallback.text : "",
      links: fallback.ok ? fallback.links : [],
      session: await encodeSession(session, config.sessionSecret),
    });
  }

  const nextSession = appendTurn(session, question, checked.text);
  log("answered", { model: provider.model, finish: result.finishReason, usage, reservedTokens: tokens });
  return json(200, {
    ok: true,
    source: "model",
    answer: checked.text,
    links: checked.links,
    session: await encodeSession(nextSession, config.sessionSecret),
  });
}

export function methodNotAllowed(): Response {
  return fail(405, "method_not_allowed");
}
