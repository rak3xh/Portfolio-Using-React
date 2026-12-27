import { isStrongSecret } from "@/lib/ai/crypto";

/**
 * Server-only configuration for RAK3XH AI. Every value comes from
 * environment variables; nothing here is ever sent to the browser.
 * Any missing or invalid value makes the feature fail closed.
 */

/**
 * The only models the server may call. All are Groq free-plan models as
 * listed in the owner's dashboard (2026-12-27). There is deliberately no
 * paid provider and no automatic fallback: an unlisted model is a
 * configuration error, never a silent switch.
 */
export const GROQ_FREE_MODELS = {
  "openai/gpt-oss-120b": { reasoning: "gpt-oss" },
  "openai/gpt-oss-20b": { reasoning: "gpt-oss" },
  "qwen/qwen3.8-27b": { reasoning: "format" },
} as const;

export type GroqModelId = keyof typeof GROQ_FREE_MODELS;

export function isAllowedGroqModel(model: string): model is GroqModelId {
  return Object.prototype.hasOwnProperty.call(GROQ_FREE_MODELS, model);
}

/** Free-plan limits shown in the owner's Groq dashboard for every candidate model. */
export const GROQ_FREE_PLAN_LIMITS = {
  requestsPerMinute: 10,
  requestsPerDay: 100,
  tokensPerMinute: 8_000,
  tokensPerDay: 200_000,
} as const;

/** Request-shape limits enforced before anything else runs. */
export const REQUEST_LIMITS = {
  maxBodyBytes: 16 * 1024,
  maxQuestionChars: 500,
  maxSessionTokenChars: 12 * 1024,
  maxHistoryTurns: 3,
  maxStoredQuestionChars: 500,
  maxStoredAnswerChars: 900,
  sessionTtlMs: 30 * 60 * 1000,
} as const;

/** Generation limits. `maxCompletionTokens` covers hidden reasoning plus the answer. */
export const GENERATION = {
  maxCompletionTokens: 700,
  maxAnswerChars: 1_200,
  temperature: 0.3,
  providerTimeoutMs: 20_000,
  limiterTimeoutMs: 5_000,
} as const;

export type AiConfig = {
  enabled: boolean;
  provider: "groq";
  groqApiKey: string;
  groqModel: GroqModelId;
  sessionSecret: string;
  limiterUrl: string;
  limiterSecret: string;
};

export type ConfigResult = { ok: true; config: AiConfig } | { ok: false; reason: "disabled" | "misconfigured"; detail: string };

type Env = Record<string, string | undefined>;

export function loadConfig(env: Env = process.env): ConfigResult {
  if (env.AI_ENABLED !== "true") return { ok: false, reason: "disabled", detail: "AI_ENABLED is not 'true'" };

  const provider = env.AI_PROVIDER ?? "groq";
  if (provider !== "groq") return { ok: false, reason: "misconfigured", detail: "unsupported AI_PROVIDER" };

  const groqApiKey = env.GROQ_API_KEY ?? "";
  if (groqApiKey.length < 20) return { ok: false, reason: "misconfigured", detail: "GROQ_API_KEY missing" };

  const groqModel = env.GROQ_MODEL ?? "openai/gpt-oss-120b";
  if (!isAllowedGroqModel(groqModel)) return { ok: false, reason: "misconfigured", detail: "GROQ_MODEL not in free-plan allowlist" };

  if (!isStrongSecret(env.AI_SESSION_SECRET)) return { ok: false, reason: "misconfigured", detail: "AI_SESSION_SECRET too short" };
  if (!isStrongSecret(env.AI_LIMITER_SECRET)) return { ok: false, reason: "misconfigured", detail: "AI_LIMITER_SECRET too short" };
  if (env.AI_LIMITER_SECRET === env.AI_SESSION_SECRET) {
    return { ok: false, reason: "misconfigured", detail: "AI_LIMITER_SECRET must differ from AI_SESSION_SECRET" };
  }

  let limiterUrl: URL;
  try {
    limiterUrl = new URL(env.AI_LIMITER_URL ?? "");
  } catch {
    return { ok: false, reason: "misconfigured", detail: "AI_LIMITER_URL invalid" };
  }
  const isLocal = limiterUrl.hostname === "127.0.0.1" || limiterUrl.hostname === "localhost";
  if (limiterUrl.protocol !== "https:" && !(isLocal && env.NODE_ENV !== "production")) {
    return { ok: false, reason: "misconfigured", detail: "AI_LIMITER_URL must use https" };
  }

  return {
    ok: true,
    config: {
      enabled: true,
      provider: "groq",
      groqApiKey,
      groqModel,
      sessionSecret: env.AI_SESSION_SECRET,
      limiterUrl: limiterUrl.toString().replace(/\/$/, ""),
      limiterSecret: env.AI_LIMITER_SECRET,
    },
  };
}
