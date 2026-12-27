import type { ApiLink } from "./client";

/**
 * Turns a validated answer into render blocks. The server already
 * allowlisted every link; markers that are not in the response's own link
 * list are dropped again here (defence in depth). No HTML is ever produced:
 * the UI renders these blocks as React elements.
 */

export type Inline = { type: "text"; value: string } | { type: "link"; link: ApiLink };
export type Block = { type: "p"; parts: Inline[] } | { type: "ul"; items: Inline[][] };

const MARKER = /\[\[([a-z]+:[a-z0-9-]+)\]\]/g;

function inline(text: string, byId: Map<string, ApiLink>): Inline[] {
  const parts: Inline[] = [];
  let last = 0;
  for (const m of text.matchAll(MARKER)) {
    const index = m.index ?? 0;
    if (index > last) parts.push({ type: "text", value: text.slice(last, index) });
    const link = byId.get(m[1]);
    if (link) parts.push({ type: "link", link });
    last = index + m[0].length;
  }
  if (last < text.length) parts.push({ type: "text", value: text.slice(last) });
  // Merge neighbouring text (split around dropped markers), then tidy the spaces left behind.
  const merged: Inline[] = [];
  for (const p of parts) {
    const prev = merged[merged.length - 1];
    if (p.type === "text" && prev?.type === "text") prev.value += p.value;
    else merged.push(p.type === "text" ? { ...p } : p);
  }
  return merged
    .map((p) => (p.type === "text" ? { ...p, value: p.value.replace(/\s+([.,;:!?])(?=\s|$)/g, "$1").replace(/ {2,}/g, " ") } : p))
    .filter((p) => p.type === "link" || p.value.length > 0);
}

export function formatAnswer(text: string, links: readonly ApiLink[]): Block[] {
  const byId = new Map(links.map((l) => [l.id, l]));
  const blocks: Block[] = [];
  for (const chunk of text.split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    let paragraph: string[] = [];
    let list: string[] = [];
    const flushParagraph = () => {
      if (paragraph.length) blocks.push({ type: "p", parts: inline(paragraph.join(" "), byId) });
      paragraph = [];
    };
    const flushList = () => {
      if (list.length) blocks.push({ type: "ul", items: list.map((item) => inline(item, byId)) });
      list = [];
    };
    for (const line of lines) {
      const bullet = /^[-•]\s+(.*)$/.exec(line);
      if (bullet) {
        flushParagraph();
        list.push(bullet[1]);
      } else {
        flushList();
        paragraph.push(line);
      }
    }
    flushParagraph();
    flushList();
  }
  return blocks.filter((b) => (b.type === "p" ? b.parts.length > 0 : b.items.length > 0));
}

/** Project slugs referenced by the answer's links, in order, for project cards. */
export function projectSlugs(links: readonly ApiLink[]): string[] {
  return links.filter((l) => l.id.startsWith("project:")).map((l) => l.id.slice("project:".length));
}

/** Delay schedule for the word-by-word reveal: quick, and capped so long answers finish in about a second. */
export function revealDelay(index: number, total: number, maxMs = 1_100, stepMs = 22): number {
  const step = total > 0 ? Math.min(stepMs, maxMs / total) : stepMs;
  return Math.round(index * step);
}

/* ------------------------------------------------------------------ */
/* Reveal sequencing (pure, so rendering never mutates state)          */
/* ------------------------------------------------------------------ */

export type Token = { type: "word"; value: string; index: number } | { type: "space"; value: string } | { type: "link"; link: ApiLink; index: number };
export type RevealBlock = { type: "p"; tokens: Token[] } | { type: "ul"; items: Token[][] };

/** Splits text into words and assigns every word and link its position in the reveal order. */
export function sequenceBlocks(blocks: readonly Block[]): { blocks: RevealBlock[]; total: number } {
  let n = 0;
  const tokens = (parts: Inline[]): Token[] =>
    parts.flatMap<Token>((p) =>
      p.type === "link"
        ? [{ type: "link", link: p.link, index: n++ }]
        : p.value
            .split(/(\s+)/)
            .filter((w) => w.length > 0)
            .map<Token>((w) => (/^\s+$/.test(w) ? { type: "space", value: w } : { type: "word", value: w, index: n++ })),
    );
  const out = blocks.map<RevealBlock>((b) => (b.type === "p" ? { type: "p", tokens: tokens(b.parts) } : { type: "ul", items: b.items.map(tokens) }));
  return { blocks: out, total: n };
}
