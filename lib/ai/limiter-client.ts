import { GENERATION } from "@/lib/ai/config";
import { randomId } from "@/lib/ai/crypto";
import { RESERVE_PATH, SIGNATURE_HEADER, isReserveResponse, signBody, type DenyScope, type ReservePayload } from "@/lib/ai/limiter-protocol";

/**
 * Calls the Cloudflare limiter. FAILS CLOSED: any network error, timeout,
 * unexpected status or malformed body is reported as "error", and the
 * caller must then refuse to call the model.
 */

export type ReserveOutcome = { kind: "allowed" } | { kind: "denied"; scope: DenyScope } | { kind: "error" };

export async function reserve(
  opts: { url: string; secret: string; ipKey: string; sessionId: string; tokens: number; now: number },
  fetchImpl: typeof fetch,
): Promise<ReserveOutcome> {
  const payload: ReservePayload = {
    v: 1,
    ts: opts.now,
    nonce: randomId(16),
    ipKey: opts.ipKey,
    sessionId: opts.sessionId,
    tokens: opts.tokens,
  };
  const body = JSON.stringify(payload);
  try {
    const res = await fetchImpl(`${opts.url}${RESERVE_PATH}`, {
      method: "POST",
      headers: { "content-type": "application/json", [SIGNATURE_HEADER]: await signBody(opts.secret, body) },
      body,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(GENERATION.limiterTimeoutMs),
    });
    if (res.status !== 200 && res.status !== 429) return { kind: "error" };
    const data: unknown = await res.json().catch(() => null);
    if (!isReserveResponse(data)) return { kind: "error" };
    if (data.ok) return res.status === 200 ? { kind: "allowed" } : { kind: "error" };
    return { kind: "denied", scope: data.scope };
  } catch {
    return { kind: "error" };
  }
}
