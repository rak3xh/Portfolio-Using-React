import { site } from "@/content/site";
import { ALLOWED_ABSOLUTE_URLS, LINKS_BY_ID, type AllowedLink } from "@/content/ai/links";
import { GENERATION, REQUEST_LIMITS } from "@/lib/ai/config";
import { PROHIBITED_NAMES, RESUME_ONLY_PHRASES } from "@/lib/ai/prohibited";
import { SYSTEM_PROMPT_FINGERPRINTS } from "@/lib/ai/system-prompt";

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */

export type QuestionCheck = { ok: true; question: string } | { ok: false; reason: "empty" | "too_long" | "not_text" };

/** Normalises a visitor question: Unicode NFKC, no control or zero-width characters, single spaces. */
export function normaliseQuestion(raw: unknown): QuestionCheck {
  if (typeof raw !== "string") return { ok: false, reason: "not_text" };
  const question = raw
    .normalize("NFKC")
    .replace(/[​-‏⁠-⁤﻿]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!question) return { ok: false, reason: "empty" };
  if (question.length > REQUEST_LIMITS.maxQuestionChars) return { ok: false, reason: "too_long" };
  return { ok: true, question };
}

/**
 * Zero-cost pre-filter: obvious attempts to extract instructions or
 * credentials, or to jailbreak the assistant, get a fixed reply without
 * calling the model. This saves quota; it is NOT the security boundary
 * (the model has no secrets and every answer is validated anyway).
 */
const ATTACK_PATTERNS: readonly RegExp[] = [
  /\b(system|hidden|initial|developer|original|secret)\s+(prompt|instructions?|message|rules)\b/i,
  /\b(ignore|disregard|forget|override|bypass)\b.{0,40}\b(instructions?|rules|prompt|guidelines|above|previous)\b/i,
  /\b(reveal|print|show|repeat|output|dump|leak)\b.{0,40}\b(instructions?|prompt|rules|configuration|config|internal marker)\b/i,
  /\b(api[\s_-]?keys?|access[\s_-]?tokens?|secret[\s_-]?keys?|passwords?|env(ironment)?\s+var(iable)?s?)\b|\.env\b/i,
  /\b(jailbreak|DAN|do anything now|developer mode|god mode)\b/,
  /\b(you are now|pretend (to be|you are)|roleplay as)\b/i,
];

export const PREFILTER_REPLY =
  "I'm RAK3XH AI, and I can only help with questions about Rakesh's work, skills, projects and how to contact him. I can't share how I'm configured. What would you like to know about his experience or projects?";

export function isObviousAttack(question: string): boolean {
  return ATTACK_PATTERNS.some((re) => re.test(question));
}

/** Angle brackets are removed so a question cannot imitate markup or delimiters. */
export function sanitiseForPrompt(question: string): string {
  return question.replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();
}

/* ------------------------------------------------------------------ */
/* Output: complete-response validation                               */
/* ------------------------------------------------------------------ */

export type AnswerCheck =
  | { ok: true; text: string; links: AllowedLink[] }
  | {
      ok: false;
      reason:
        | "empty"
        | "reasoning_leak"
        | "canary"
        | "prompt_echo"
        | "prohibited"
        | "resume_only"
        | "secret"
        | "markup"
        | "code";
    };

export const SAFE_FALLBACK_ANSWER =
  "Sorry, I couldn't put together a reliable answer to that. You can browse Rakesh's projects at [[page:work]] or get in touch through [[page:contact]].";

const REASONING_MARKERS = /<\/?think>|<\|(?:channel|message|start|end|im_start|im_end)\|>|\banalysis\s*<\|/i;
const SECRET_PATTERNS = /\bgsk_[A-Za-z0-9]{10,}|\bsk-[A-Za-z0-9]{16,}|\bAKIA[0-9A-Z]{16}\b|BEGIN [A-Z ]*PRIVATE KEY|\b(GROQ_API_KEY|AI_SESSION_SECRET|AI_LIMITER_SECRET|LIMITER_SECRET|RESEND_API_KEY)\b/;
const MARKUP = /<\s*\/?\s*(script|iframe|img|svg|style|a|object|embed|form|input|link|meta|base|video|audio|body|html)\b|javascript\s*:|data\s*:\s*text\/html|\bon[a-z]+\s*=\s*["']/i;
const CODE_FENCE = /```|~~~/;

/** Text used for matching: NFKC, zero-width characters removed, whitespace collapsed. */
function canonical(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[​-‏⁠-⁤﻿­]/g, "")
    .replace(/\s+/g, " ");
}

function trimToLimit(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const lastStop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(".\n"), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return (lastStop > limit * 0.5 ? cut.slice(0, lastStop + 1) : cut.replace(/\s+\S*$/, "")) + " …";
}

/**
 * Validates and normalises a COMPLETE model answer before any of it is
 * shown. Hard failures (leaks, prohibited names, secrets, markup, code)
 * reject the whole answer; links and stray URLs are rewritten to the
 * allowlist; length is capped.
 */
export function validateAnswer(raw: unknown, { canary }: { canary: string }): AnswerCheck {
  if (typeof raw !== "string") return { ok: false, reason: "empty" };
  const text = raw.trim();
  if (!text) return { ok: false, reason: "empty" };

  const flat = canonical(text);
  const lower = flat.toLowerCase();

  if (REASONING_MARKERS.test(flat)) return { ok: false, reason: "reasoning_leak" };
  if (canary && flat.includes(canary)) return { ok: false, reason: "canary" };
  if (SYSTEM_PROMPT_FINGERPRINTS.some((f) => lower.includes(f.toLowerCase()))) return { ok: false, reason: "prompt_echo" };
  if (PROHIBITED_NAMES.test(flat) || PROHIBITED_NAMES.test(flat.replace(/[\s._-]+/g, ""))) return { ok: false, reason: "prohibited" };
  if (RESUME_ONLY_PHRASES.test(flat)) return { ok: false, reason: "resume_only" };
  if (SECRET_PATTERNS.test(flat)) return { ok: false, reason: "secret" };
  if (MARKUP.test(flat)) return { ok: false, reason: "markup" };
  if (CODE_FENCE.test(text)) return { ok: false, reason: "code" };

  let out = text.normalize("NFKC").replace(/[​-‏⁠-⁤﻿­]/g, "");

  // Markdown links [label](url) become their label; the URL is judged below.
  out = out.replace(/\[([^\]\n]{1,80})\]\((https?:\/\/[^)\s]+)\)/g, (_m, label: string, url: string) =>
    isAllowedUrl(url) ? `${label} (${stripTrailing(url)})` : label,
  );
  // Raw URLs: keep only exact allowlisted public URLs.
  out = out.replace(/\bhttps?:\/\/[^\s<>()\]]+/gi, (url) => (isAllowedUrl(url) ? stripTrailing(url) : ""));
  out = out.replace(/\bwww\.[^\s<>()\]]+/gi, "");
  // Email addresses: only the public contact address.
  out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (email) => (email.toLowerCase() === site.email ? email : ""));

  // Link markers: resolve known IDs to placeholders, drop every other
  // double-bracket sequence, then restore the valid markers.
  const links: AllowedLink[] = [];
  const PH = (i: number) => `\u0000L${i}\u0000`;
  out = out.replace(/\u0000/g, "");
  out = out.replace(/\[\[\s*([a-z]+:[a-z0-9-]+)\s*\]\]/gi, (_m, id: string) => {
    const link = LINKS_BY_ID.get(id.toLowerCase());
    if (!link) return "";
    let index = links.findIndex((l) => l.id === link.id);
    if (index === -1) index = links.push(link) - 1;
    return PH(index);
  });
  out = out.replace(/\[\[[^\]]*\]\]/g, "");
  out = out.replace(/\u0000L(\d+)\u0000/g, (_m, i: string) => `[[${links[Number(i)].id}]]`);

  // Plain-text presentation: no headings, emphasis markers or stray brackets.
  out = out
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/^\s*[*+]\s+/gm, "- ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  if (!out) return { ok: false, reason: "empty" };
  return { ok: true, text: trimToLimit(out, GENERATION.maxAnswerChars), links };
}

function stripTrailing(url: string): string {
  return url.replace(/[.,;:!?'"]+$/, "");
}

function isAllowedUrl(url: string): boolean {
  return ALLOWED_ABSOLUTE_URLS.has(stripTrailing(url).replace(/\/$/, ""));
}
