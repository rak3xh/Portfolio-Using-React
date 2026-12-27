import { fromBase64Url, hmacSha256, timingSafeEqual, toBase64Url } from "./crypto";

/**
 * Wire protocol between the Vercel API route and the Cloudflare limiter
 * Worker. Shared by both sides (relative import only, no path aliases, so
 * the Worker bundler can include it).
 *
 * Every request body is signed with HMAC-SHA256 using LIMITER_SECRET. The
 * Worker rejects unsigned, stale (> 60 s) or replayed requests, so nobody
 * can call the limiter directly or forge another visitor's identity.
 */

export const SIGNATURE_HEADER = "x-rak3xh-signature";
export const RESERVE_PATH = "/v1/reserve";
export const MAX_CLOCK_SKEW_MS = 60_000;
export const MAX_BODY_BYTES = 2_048;

export type ReservePayload = {
  v: 1;
  ts: number;
  nonce: string;
  ipKey: string;
  sessionId: string;
  tokens: number;
};

export type DenyScope = "ip" | "session" | "global" | "disabled";
export type ReserveResponse = { ok: true } | { ok: false; scope: DenyScope };

const DOMAIN = "rak3xh-ai/limiter/v1";

export async function signBody(secret: string, body: string): Promise<string> {
  return toBase64Url(await hmacSha256(secret, `${DOMAIN}|${body}`));
}

export function isReservePayload(value: unknown): value is ReservePayload {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    v.v === 1 &&
    Number.isSafeInteger(v.ts) &&
    typeof v.nonce === "string" &&
    /^[A-Za-z0-9_-]{16,64}$/.test(v.nonce) &&
    typeof v.ipKey === "string" &&
    /^[0-9a-f]{32}$/.test(v.ipKey) &&
    typeof v.sessionId === "string" &&
    /^[A-Za-z0-9_-]{16,64}$/.test(v.sessionId) &&
    Number.isSafeInteger(v.tokens) &&
    (v.tokens as number) > 0 &&
    (v.tokens as number) <= 100_000 &&
    Object.keys(v).length === 6
  );
}

export type VerifyResult = { ok: true; payload: ReservePayload } | { ok: false; reason: "too_large" | "bad_signature" | "malformed" | "stale" };

export async function verifyReserveRequest(secret: string, body: string, signature: string | null, now: number): Promise<VerifyResult> {
  if (body.length > MAX_BODY_BYTES) return { ok: false, reason: "too_large" };
  const given = signature ? fromBase64Url(signature) : null;
  const expected = fromBase64Url(await signBody(secret, body));
  if (!given || !expected || !timingSafeEqual(given, expected)) return { ok: false, reason: "bad_signature" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!isReservePayload(parsed)) return { ok: false, reason: "malformed" };
  if (Math.abs(now - parsed.ts) > MAX_CLOCK_SKEW_MS) return { ok: false, reason: "stale" };
  return { ok: true, payload: parsed };
}

export function isReserveResponse(value: unknown): value is ReserveResponse {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  if (v.ok === true) return true;
  return v.ok === false && (v.scope === "ip" || v.scope === "session" || v.scope === "global" || v.scope === "disabled");
}
