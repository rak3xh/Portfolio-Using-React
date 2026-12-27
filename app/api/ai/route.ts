import { handleAiRequest, methodNotAllowed } from "@/lib/ai/handler";

/**
 * POST /api/ai: RAK3XH AI backend foundation (no UI yet).
 * All logic lives in lib/ai/handler.ts; credentials stay server-side.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(req: Request) {
  return handleAiRequest(req, {
    env: process.env,
    fetch: globalThis.fetch,
    now: Date.now,
    // Structured, content-free log line: never visitor text, IPs or credentials.
    log: (event) => console.info(JSON.stringify(event)),
  });
}

export function GET() {
  return methodNotAllowed();
}
