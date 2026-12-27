import { REQUEST_LIMITS } from "@/lib/ai/config";
import { fromBase64Url, hmacSha256, randomId, timingSafeEqual, toBase64Url, utf8 } from "@/lib/ai/crypto";

/**
 * Signed, expiring conversation state. The browser holds the token, but
 * only the server can create a valid one, so a visitor cannot forge
 * earlier assistant turns to steer the model. Only validated answers are
 * ever written into a token.
 */

export type Turn = { q: string; a: string };
export type Session = { sid: string; iat: number; exp: number; turns: Turn[] };

const PREFIX = "v1";
const DOMAIN = "rak3xh-ai/session/v1";

async function sign(secret: string, body: string): Promise<string> {
  return toBase64Url(await hmacSha256(secret, `${DOMAIN}|${body}`));
}

export function newSession(now: number): Session {
  return { sid: randomId(16), iat: now, exp: now + REQUEST_LIMITS.sessionTtlMs, turns: [] };
}

export async function encodeSession(session: Session, secret: string): Promise<string> {
  const body = `${PREFIX}.${toBase64Url(utf8(JSON.stringify(session)))}`;
  return `${body}.${await sign(secret, body)}`;
}

export type SessionCheck = { ok: true; session: Session } | { ok: false; reason: "malformed" | "bad_signature" | "expired" };

function isSession(value: unknown): value is Session {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.sid === "string" &&
    /^[A-Za-z0-9_-]{16,64}$/.test(v.sid) &&
    Number.isSafeInteger(v.iat) &&
    Number.isSafeInteger(v.exp) &&
    Array.isArray(v.turns) &&
    v.turns.length <= REQUEST_LIMITS.maxHistoryTurns &&
    v.turns.every(
      (t) =>
        !!t &&
        typeof t === "object" &&
        typeof (t as Turn).q === "string" &&
        typeof (t as Turn).a === "string" &&
        (t as Turn).q.length <= REQUEST_LIMITS.maxStoredQuestionChars &&
        (t as Turn).a.length <= REQUEST_LIMITS.maxStoredAnswerChars,
    )
  );
}

export async function decodeSession(token: string, secret: string, now: number): Promise<SessionCheck> {
  if (typeof token !== "string" || token.length > REQUEST_LIMITS.maxSessionTokenChars) return { ok: false, reason: "malformed" };
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== PREFIX) return { ok: false, reason: "malformed" };

  const body = `${parts[0]}.${parts[1]}`;
  const given = fromBase64Url(parts[2]);
  const expected = fromBase64Url(await sign(secret, body));
  if (!given || !expected || !timingSafeEqual(given, expected)) return { ok: false, reason: "bad_signature" };

  const json = fromBase64Url(parts[1]);
  if (!json) return { ok: false, reason: "malformed" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(json));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!isSession(parsed)) return { ok: false, reason: "malformed" };
  if (parsed.exp <= now || parsed.iat > now + 60_000) return { ok: false, reason: "expired" };
  return { ok: true, session: parsed };
}

/** Appends a validated turn, keeping only the most recent turns within the stored limits. */
export function appendTurn(session: Session, question: string, answer: string): Session {
  const turn: Turn = {
    q: question.slice(0, REQUEST_LIMITS.maxStoredQuestionChars),
    a: answer.slice(0, REQUEST_LIMITS.maxStoredAnswerChars),
  };
  return { ...session, turns: [...session.turns, turn].slice(-REQUEST_LIMITS.maxHistoryTurns) };
}
