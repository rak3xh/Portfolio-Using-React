import { GROQ_FREE_MODELS, isAllowedGroqModel, type GroqModelId } from "@/lib/ai/config";
import type { AiProvider, GenerateRequest, GenerateResult } from "@/lib/ai/provider";

/**
 * Groq chat completions (OpenAI-compatible REST API), per
 * https://console.groq.com/docs/api-reference#chat-create (checked 2026-12-27).
 *
 * - Fixed endpoint; redirects are refused.
 * - No `tools` are ever sent (tool_choice then defaults to "none"), and a
 *   response that reports tool calls or executed tools is rejected.
 * - Reasoning is requested at low effort and excluded from the response;
 *   only `message.content` is ever read.
 * - Non-streaming: the complete answer is validated before anyone sees it.
 */

export const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

type GroqMessage = { role: "system" | "user" | "assistant"; content: string };

export function buildGroqBody(model: GroqModelId, req: GenerateRequest): Record<string, unknown> {
  const messages: GroqMessage[] = [{ role: "system", content: req.system }, ...req.turns];
  const reasoning =
    GROQ_FREE_MODELS[model].reasoning === "gpt-oss"
      ? { reasoning_effort: "low", include_reasoning: false }
      : { reasoning_format: "hidden" };
  return {
    model,
    messages,
    max_completion_tokens: req.maxOutputTokens,
    temperature: req.temperature,
    stream: false,
    n: 1,
    ...reasoning,
  };
}

type GroqChoice = {
  message?: { content?: unknown; tool_calls?: unknown; executed_tools?: unknown; reasoning?: unknown };
  finish_reason?: unknown;
};

function parseResponse(data: unknown): GenerateResult {
  if (!data || typeof data !== "object") return { ok: false, kind: "bad_response" };
  const d = data as { choices?: GroqChoice[]; usage?: Record<string, unknown>; executed_tools?: unknown };
  const choice = Array.isArray(d.choices) ? d.choices[0] : undefined;
  const message = choice?.message;
  if (!message || typeof message.content !== "string") return { ok: false, kind: "bad_response" };

  const hasTools = (v: unknown) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0);
  if (hasTools(message.tool_calls) || hasTools(message.executed_tools) || hasTools(d.executed_tools)) {
    return { ok: false, kind: "bad_response" };
  }

  const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const usage = d.usage
    ? { prompt: n(d.usage.prompt_tokens), completion: n(d.usage.completion_tokens), total: n(d.usage.total_tokens) }
    : null;
  return { ok: true, text: message.content, finishReason: typeof choice?.finish_reason === "string" ? choice.finish_reason : "unknown", usage };
}

export function createGroqProvider(opts: { apiKey: string; model: string; fetchImpl: typeof fetch }): AiProvider {
  const { apiKey, model, fetchImpl } = opts;
  return {
    id: "groq",
    model,
    async generate(req) {
      // Defence in depth: never call a model outside the free-plan allowlist.
      if (!isAllowedGroqModel(model)) return { ok: false, kind: "bad_request" };
      let res: Response;
      try {
        res = await fetchImpl(GROQ_CHAT_URL, {
          method: "POST",
          headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
          body: JSON.stringify(buildGroqBody(model, req)),
          redirect: "error",
          cache: "no-store",
          signal: AbortSignal.timeout(req.timeoutMs),
        });
      } catch {
        return { ok: false, kind: "unavailable" };
      }
      if (res.status === 429) return { ok: false, kind: "rate_limited", status: 429 };
      if (res.status === 401 || res.status === 403) return { ok: false, kind: "auth", status: res.status };
      if ([400, 404, 413, 422].includes(res.status)) return { ok: false, kind: "bad_request", status: res.status };
      if (res.status !== 200) return { ok: false, kind: "unavailable", status: res.status };
      const data: unknown = await res.json().catch(() => null);
      return parseResponse(data);
    },
  };
}
