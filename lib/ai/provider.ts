import type { AiConfig } from "@/lib/ai/config";
import { createGroqProvider } from "@/lib/ai/providers/groq";

/**
 * Provider abstraction. Exactly ONE configured free provider is used per
 * deployment. There is no fallback chain and no paid provider: when the
 * provider fails or its free quota is exhausted, the request fails and the
 * visitor sees a temporary-unavailable message.
 */

export type ChatTurn = { role: "user" | "assistant"; content: string };

export type GenerateRequest = {
  system: string;
  turns: ChatTurn[];
  maxOutputTokens: number;
  temperature: number;
  timeoutMs: number;
};

export type ProviderErrorKind =
  | "rate_limited" // provider quota / rate limit reached (HTTP 429)
  | "auth" // credentials rejected (401/403): configuration problem
  | "bad_request" // request rejected (400/404/413/422)
  | "unavailable" // provider error, timeout or network failure
  | "bad_response"; // response did not match the expected shape, or showed tool activity

export type GenerateResult =
  | { ok: true; text: string; finishReason: string; usage: { prompt: number; completion: number; total: number } | null }
  | { ok: false; kind: ProviderErrorKind; status?: number };

export type AiProvider = {
  id: string;
  model: string;
  generate(req: GenerateRequest): Promise<GenerateResult>;
};

export function createProvider(config: AiConfig, fetchImpl: typeof fetch): AiProvider {
  switch (config.provider) {
    case "groq":
      return createGroqProvider({ apiKey: config.groqApiKey, model: config.groqModel, fetchImpl });
  }
}
