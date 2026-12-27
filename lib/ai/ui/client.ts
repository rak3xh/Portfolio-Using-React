/**
 * Browser-side helpers for RAK3XH AI. No secrets and no server-only
 * imports: this module ships to the browser.
 *
 * Contract (POST /api/ai, see lib/ai/handler.ts):
 *   request  { question: string } | { suggestion: string }, optional { session }
 *   success  { ok: true, source, answer, links: {id,label,href}[], session }
 *   failure  { ok: false, error, message }
 */

export type ApiLink = { id: string; label: string; href: string };

export type AskPayload = ({ question: string } | { suggestion: string }) & { session?: string | null };

export type AskSuccess = { ok: true; answer: string; links: ApiLink[]; session: string; source: string };
export type AskFailure = { ok: false; error: string; message: string; status: number };
export type AskResult = AskSuccess | AskFailure;

const NETWORK_MESSAGE = "Couldn't reach RAK3XH AI. Check your connection and try again.";
const UNKNOWN_MESSAGE = "RAK3XH AI is temporarily unavailable. Please try again later, or use the contact form.";

/** Only same-site paths, https links and mailto: may ever be rendered as links. */
export function isSafeHref(href: unknown): href is string {
  return typeof href === "string" && (/^\/(?!\/)/.test(href) || /^https:\/\/[^\s]+$/.test(href) || /^mailto:[^\s@]+@[^\s@]+$/.test(href));
}

function isLink(value: unknown): value is ApiLink {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === "string" && /^[a-z]+:[a-z0-9-]+$/.test(v.id) && typeof v.label === "string" && v.label.length <= 120 && isSafeHref(v.href);
}

/** Validates the server's JSON defensively; anything unexpected becomes a failure. */
export function parseAskResponse(status: number, data: unknown): AskResult {
  if (data && typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (d.ok === true && status === 200 && typeof d.answer === "string" && d.answer.length <= 2_000 && typeof d.session === "string" && Array.isArray(d.links)) {
      return {
        ok: true,
        answer: d.answer,
        links: d.links.filter(isLink),
        session: d.session,
        source: typeof d.source === "string" ? d.source : "model",
      };
    }
    if (d.ok === false && typeof d.error === "string") {
      return {
        ok: false,
        error: d.error,
        message: typeof d.message === "string" && d.message.length <= 300 ? d.message : UNKNOWN_MESSAGE,
        status,
      };
    }
  }
  return { ok: false, error: "unavailable", message: UNKNOWN_MESSAGE, status };
}

export async function askRakexh(payload: AskPayload, signal?: AbortSignal): Promise<AskResult> {
  const body: Record<string, string> = "question" in payload ? { question: payload.question } : { suggestion: payload.suggestion };
  if (payload.session) body.session = payload.session;
  try {
    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      credentials: "same-origin",
      signal,
    });
    const data: unknown = await res.json().catch(() => null);
    return parseAskResponse(res.status, data);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return { ok: false, error: "aborted", message: "", status: 0 };
    return { ok: false, error: "network", message: NETWORK_MESSAGE, status: 0 };
  }
}

export type ErrorKind = "quota" | "limited" | "offline" | "retry";

/** How the UI presents each failure. Quota and rate limits are not retryable right away. */
export function classifyError(error: string): ErrorKind {
  if (error === "resting") return "quota";
  if (error === "rate_limited") return "limited";
  if (error === "disabled") return "offline";
  return "retry";
}

/* ------------------------------------------------------------------ */
/* Conversation persistence (sessionStorage: this tab only)            */
/* ------------------------------------------------------------------ */

export type StoredMessage =
  | { id: string; role: "user"; text: string }
  | { id: string; role: "assistant"; text: string; links: ApiLink[] };

export type StoredConversation = { v: 1; session: string | null; messages: StoredMessage[] };

export const STORAGE_KEY = "rak3xh-ai:conversation:v1";
const MAX_STORED_MESSAGES = 24;

function isStoredMessage(m: unknown): m is StoredMessage {
  if (!m || typeof m !== "object") return false;
  const v = m as Record<string, unknown>;
  if (typeof v.id !== "string" || typeof v.text !== "string" || v.text.length > 2_000) return false;
  if (v.role === "user") return true;
  return v.role === "assistant" && Array.isArray(v.links) && v.links.every(isLink);
}

export function parseStoredConversation(raw: string | null): StoredConversation | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (data.v !== 1 || !Array.isArray(data.messages)) return null;
    const messages = data.messages.filter(isStoredMessage).slice(-MAX_STORED_MESSAGES);
    const session = typeof data.session === "string" && data.session.length < 16_000 ? data.session : null;
    return { v: 1, session, messages };
  } catch {
    return null;
  }
}

export function loadConversation(): StoredConversation | null {
  try {
    return parseStoredConversation(window.sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveConversation(conversation: StoredConversation): void {
  try {
    const trimmed: StoredConversation = { ...conversation, messages: conversation.messages.slice(-MAX_STORED_MESSAGES) };
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    /* storage unavailable (private mode, quota): conversation lasts for this view only */
  }
}

export function clearConversation(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
