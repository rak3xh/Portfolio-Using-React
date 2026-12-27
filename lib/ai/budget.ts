import { GENERATION, GROQ_FREE_PLAN_LIMITS } from "@/lib/ai/config";

/**
 * Token budgeting. Estimates deliberately over-count (about 3.5 characters
 * per token), and each request reserves its worst case: the whole prompt
 * plus the full completion allowance. Over-reserving can only make the
 * assistant unavailable sooner; it can never exceed the provider quota.
 */

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3.5);
}

/** Per-message overhead for chat formatting (role markers etc.). */
const MESSAGE_OVERHEAD_TOKENS = 8;

export function estimatePromptTokens(parts: { system: string; turns: { content: string }[] }): number {
  return (
    estimateTokens(parts.system) +
    MESSAGE_OVERHEAD_TOKENS +
    parts.turns.reduce((sum, t) => sum + estimateTokens(t.content) + MESSAGE_OVERHEAD_TOKENS, 0)
  );
}

export function reservationTokens(promptTokens: number): number {
  return promptTokens + GENERATION.maxCompletionTokens;
}

/** Use only this share of any provider quota. */
export const SAFETY_FACTOR = 0.8;

/** Largest prompt (incl. completion allowance) a single request may reserve. */
export const MAX_RESERVATION_TOKENS = 4_500;

/** Owner-approved conservative daily cap (approved 2026-12-27). */
export const OWNER_DAILY_REQUEST_CAP = 40;

export type GlobalCaps = {
  requestsPerMinute: number;
  tokensPerMinute: number;
  requestsPerDay: number;
  tokensPerDay: number;
};

/**
 * Global caps derived from the free-plan limits. The day cap is the smallest
 * of: the owner's cap, 80% of RPD, and 80% of TPD divided by the worst-case
 * reservation. The Worker enforces its own copy of these numbers (see
 * cloudflare/limiter/wrangler.jsonc); a test keeps the two in step.
 */
export function deriveGlobalCaps(limits = GROQ_FREE_PLAN_LIMITS): GlobalCaps {
  const tokensPerDay = Math.floor(limits.tokensPerDay * SAFETY_FACTOR);
  const tokensPerMinute = Math.floor(limits.tokensPerMinute * SAFETY_FACTOR);
  const requestsPerDay = Math.min(
    OWNER_DAILY_REQUEST_CAP,
    Math.floor(limits.requestsPerDay * SAFETY_FACTOR),
    Math.floor(tokensPerDay / MAX_RESERVATION_TOKENS),
  );
  return {
    requestsPerMinute: Math.floor(limits.requestsPerMinute * SAFETY_FACTOR),
    tokensPerMinute,
    requestsPerDay,
    tokensPerDay,
  };
}
