import { NextResponse, type NextRequest } from "next/server";
import { MIN_FILL_MS, normalise, validate } from "@/lib/contact";

/**
 * POST /api/contact: validates a contact-form submission and delivers it by
 * email through Resend's HTTP API. Credentials live only in server-side
 * environment variables (see .env.example); nothing here reaches the browser.
 *
 * The response is { ok: true } only after Resend has accepted the email.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT = { max: 5, windowMs: 10 * 60 * 1000 };
const MAX_TRACKED_CLIENTS = 5000;

// Best-effort, per-instance rate limiting. Serverless instances do not share
// memory, so this slows down abuse rather than guaranteeing a global limit.
const hits = new Map<string, number[]>();

function rateLimited(key: string, now: number) {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  if (recent.length >= RATE_LIMIT.max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > MAX_TRACKED_CLIENTS) {
    const oldest = hits.keys().next().value;
    if (oldest !== undefined) hits.delete(oldest);
  }
  return false;
}

function clientKey(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip") || "unknown";
}

function json(status: number, body: Record<string, unknown>, headers?: Record<string, string>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients; still subject to every other check
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json(403, { ok: false, error: "forbidden" });

  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return json(415, { ok: false, error: "unsupported_media_type" });
  }

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json(413, { ok: false, error: "too_large" });

  const now = Date.now();
  if (rateLimited(clientKey(req), now)) {
    return json(429, { ok: false, error: "rate_limited" }, { "Retry-After": String(RATE_LIMIT.windowMs / 1000) });
  }

  let raw: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return json(413, { ok: false, error: "too_large" });
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    raw = parsed as Record<string, unknown>;
  } catch {
    return json(400, { ok: false, error: "invalid_json" });
  }

  // Spam traps: a hidden field humans never fill, and a minimum fill time.
  const honeypot = typeof raw.company === "string" ? raw.company.trim() : "";
  const startedAt = typeof raw.startedAt === "number" ? raw.startedAt : 0;
  if (honeypot || !startedAt || now - startedAt < MIN_FILL_MS || now - startedAt > 24 * 60 * 60 * 1000) {
    // Same shape as a validation failure: do not tell bots which check tripped.
    return json(400, { ok: false, error: "rejected" });
  }

  const input = normalise(raw);
  const errors = validate(input);
  if (Object.keys(errors).length) return json(422, { ok: false, error: "validation", fields: errors });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  const to = process.env.CONTACT_TO_EMAIL;
  if (!apiKey || !from || !to) {
    console.error("contact: email delivery is not configured (missing environment variables)");
    return json(503, { ok: false, error: "not_configured" });
  }

  const idempotencyKey =
    typeof raw.idempotencyKey === "string" && /^[A-Za-z0-9-]{16,64}$/.test(raw.idempotencyKey)
      ? `contact-${raw.idempotencyKey}`
      : undefined;

  const text = [
    `New message from the portfolio contact form`,
    ``,
    `Name:    ${input.name}`,
    `Email:   ${input.email}`,
    `Subject: ${input.subject}`,
    ``,
    input.message,
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: input.email,
        subject: `[Portfolio] ${input.subject}`,
        text,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      console.error(`contact: email provider rejected the request (HTTP ${res.status})`);
      return json(502, { ok: false, error: "delivery_failed" });
    }
    const data = (await res.json().catch(() => null)) as { id?: string } | null;
    if (!data?.id) {
      console.error("contact: email provider response did not include a message id");
      return json(502, { ok: false, error: "delivery_failed" });
    }
    return json(200, { ok: true });
  } catch {
    console.error("contact: email provider request failed or timed out");
    return json(502, { ok: false, error: "delivery_failed" });
  }
}

export function GET() {
  return json(405, { ok: false, error: "method_not_allowed" }, { Allow: "POST" });
}
