"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { ArrowRight, ArrowUpRight, CloseIcon, SendIcon } from "@/components/icons";
import { SUGGESTIONS } from "@/content/ai/faq";
import { projects } from "@/content/projects";
import { formatAnswer, projectSlugs, revealDelay, sequenceBlocks, type Token } from "@/lib/ai/ui/answer";
import {
  askRakexh,
  classifyError,
  clearConversation,
  loadConversation,
  saveConversation,
  type ApiLink,
  type AskPayload,
  type ErrorKind,
  type StoredMessage,
} from "@/lib/ai/ui/client";

/**
 * RAK3XH AI dialog: "signal lock" design. A native modal <dialog> makes the
 * rest of the page inert (focus trap) and handles Escape. Answers are shown
 * only after the server has validated the complete response; the word
 * reveal is purely presentational.
 */

type Message = StoredMessage & { fresh?: boolean };
type Failure = { kind: ErrorKind; message: string; retry: AskPayload | null; label: string };

const MAX_QUESTION = 500;
const DIALOG_ID = "rak3xh-ai-dialog";

function uid() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

function SignalBars({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`ai-signal ${className}`}>
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

function AnswerLink({ link, onNavigate }: { link: ApiLink; onNavigate: () => void }) {
  const cls =
    "inline-flex items-baseline gap-1 rounded-md border border-[#c4f04a]/30 bg-[#c4f04a]/10 px-1.5 py-px font-medium text-[#dff79a] no-underline transition-colors hover:border-[#c4f04a] hover:bg-[#c4f04a]/20";
  if (link.href.startsWith("/")) {
    return (
      <Link href={link.href} onClick={onNavigate} className={cls}>
        {link.label}
      </Link>
    );
  }
  return (
    <a href={link.href} className={cls} rel={link.href.startsWith("mailto:") ? undefined : "noopener"}>
      {link.label}
      {link.href.startsWith("https://") ? <ArrowUpRight size={11} className="self-center" /> : null}
    </a>
  );
}

/** Renders sequenced tokens; each word or link fades in at its place in the reveal order. */
function RevealTokens({ tokens, animate, total, onNavigate }: { tokens: Token[]; animate: boolean; total: number; onNavigate: () => void }) {
  return (
    <>
      {tokens.map((t, i) => {
        if (t.type === "space") return t.value;
        const style = animate ? { animationDelay: `${revealDelay(t.index, total)}ms` } : undefined;
        const cls = animate ? "ai-word" : undefined;
        if (t.type === "link") {
          return (
            <span key={i} className={cls} style={style}>
              <AnswerLink link={t.link} onNavigate={onNavigate} />
            </span>
          );
        }
        return animate ? (
          <span key={i} className={cls} style={style}>
            {t.value}
          </span>
        ) : (
          t.value
        );
      })}
    </>
  );
}

function AssistantAnswer({ message, onNavigate }: { message: Extract<Message, { role: "assistant" }>; onNavigate: () => void }) {
  const blocks = useMemo(() => formatAnswer(message.text, message.links), [message.text, message.links]);
  const sequenced = useMemo(() => sequenceBlocks(blocks), [blocks]);
  const animate = !!message.fresh && !prefersReducedMotion();
  const slugs = projectSlugs(message.links);
  const cards = slugs.map((slug) => projects.find((p) => p.slug === slug)).filter((p): p is (typeof projects)[number] => !!p);
  const otherLinks = message.links.filter((l) => !l.id.startsWith("project:"));
  const inlineIds = new Set(blocks.flatMap((b) => (b.type === "p" ? b.parts : b.items.flat())).flatMap((p) => (p.type === "link" ? [p.link.id] : [])));
  const extraLinks = otherLinks.filter((l) => !inlineIds.has(l.id));

  return (
    <div className="space-y-3 text-[1.02rem] leading-[1.75] text-white/85">
      {sequenced.blocks.map((block, i) =>
        block.type === "p" ? (
          <p key={i}>
            <RevealTokens tokens={block.tokens} animate={animate} total={sequenced.total} onNavigate={onNavigate} />
          </p>
        ) : (
          <ul key={i} className="space-y-1.5">
            {block.items.map((item, j) => (
              <li key={j} className="flex gap-2.5">
                <span aria-hidden="true" className="mt-[0.7em] h-1 w-1 shrink-0 rounded-full bg-[#c4f04a]" />
                <span>
                  <RevealTokens tokens={item} animate={animate} total={sequenced.total} onNavigate={onNavigate} />
                </span>
              </li>
            ))}
          </ul>
        ),
      )}

      {extraLinks.length ? (
        <ul className={`flex flex-wrap gap-2 pt-1 ${animate ? "ai-fade" : ""}`} aria-label="Related links">
          {extraLinks.map((l) => (
            <li key={l.id}>
              <AnswerLink link={l} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      ) : null}

      {cards.length ? (
        <ul className={`grid gap-2 pt-2 sm:grid-cols-2 ${animate ? "ai-fade" : ""}`} aria-label="Related projects">
          {cards.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/work/${p.slug}`}
                onClick={onNavigate}
                className="group flex h-full flex-col rounded-xl border border-white/10 bg-white/[0.03] p-3.5 transition-colors hover:border-[#c4f04a]/50 hover:bg-white/[0.06]"
              >
                <span className="flex items-center justify-between gap-2 font-mono text-[0.68rem] text-white/50">
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#c4f04a]" />
                    {p.badge}
                  </span>
                  <span>{p.year}</span>
                </span>
                <span className="mt-2 font-display text-[1.02rem] leading-snug font-semibold tracking-[-0.01em] text-white">{p.title}</span>
                <span className="mt-1 line-clamp-2 text-[0.85rem] leading-relaxed text-white/60">{p.tagline}</span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[0.8rem] text-[#dff79a]">
                  Case study <ArrowRight size={13} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dialog                                                              */
/* ------------------------------------------------------------------ */

/** Something to send as soon as the dialog is open (from the hero terminal): a pre-written suggestion or a typed question. */
export type AssistantRequest = { id: number; suggestion?: string; question?: string };

export default function AssistantDialog({
  open,
  onClose,
  request = null,
}: {
  open: boolean;
  onClose: () => void;
  request?: AssistantRequest | null;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inFlight = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const [initial] = useState(() => loadConversation());
  const [messages, setMessages] = useState<Message[]>(() => initial?.messages ?? []);
  const [session, setSession] = useState<string | null>(() => initial?.session ?? null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [input, setInput] = useState("");
  const [announcement, setAnnouncement] = useState("");

  // Open / close the native modal dialog.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.classList.add("ai-scroll-lock");
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
      document.documentElement.classList.remove("ai-scroll-lock");
    }
  }, [open]);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      document.documentElement.classList.remove("ai-scroll-lock");
    },
    [],
  );

  // Persist the conversation for this tab.
  useEffect(() => {
    saveConversation({
      v: 1,
      session,
      messages: messages.map<StoredMessage>((m) =>
        m.role === "user" ? { id: m.id, role: "user", text: m.text } : { id: m.id, role: "assistant", text: m.text, links: m.links },
      ),
    });
  }, [messages, session]);

  // Keep the latest message in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [messages.length, pending, failure]);

  const send = useCallback(
    async (payload: AskPayload, label: string, retrying = false) => {
      if (inFlight.current) return; // one request at a time
      inFlight.current = true;
      setFailure(null);
      if (!retrying) setMessages((m) => [...m, { id: uid(), role: "user", text: label }]);
      setPending(true);
      setAnnouncement("RAK3XH AI is thinking.");

      const controller = new AbortController();
      abortRef.current = controller;
      let result = await askRakexh({ ...payload, session }, controller.signal);

      // An expired or rejected conversation restarts transparently, once.
      if (!result.ok && result.error === "invalid_session") {
        setSession(null);
        result = await askRakexh({ ...payload, session: null }, controller.signal);
      }

      inFlight.current = false;
      setPending(false);
      if (result.ok) {
        setSession(result.session);
        setMessages((m) => [...m, { id: uid(), role: "assistant", text: result.answer, links: result.links, fresh: true }]);
        setAnnouncement(`RAK3XH AI: ${result.answer.replace(/\[\[[^\]]+\]\]/g, "")}`);
      } else if (result.error !== "aborted") {
        const kind = classifyError(result.error);
        setFailure({ kind, message: result.message, retry: kind === "retry" ? payload : null, label });
        setAnnouncement(result.message);
      }
    },
    [session],
  );

  // Send a quick prompt chosen outside the dialog, exactly once per request.
  const handledRequest = useRef<number | null>(null);
  useEffect(() => {
    if (!open || !request || handledRequest.current === request.id) return;
    const suggestion = request.suggestion ? SUGGESTIONS.find((s) => s.id === request.suggestion) : undefined;
    // Typed questions get exactly the same normalisation and length limit as the dialog's own field.
    const question = request.question?.replace(/\s+/g, " ").trim() ?? "";
    if (!suggestion && (!question || question.length > MAX_QUESTION)) return;
    // Next frame: the dialog is shown first, and the send never runs inside the effect itself.
    const frame = requestAnimationFrame(() => {
      handledRequest.current = request.id;
      if (suggestion) void send({ suggestion: suggestion.id }, suggestion.label);
      else void send({ question }, question);
    });
    return () => cancelAnimationFrame(frame);
  }, [open, request, send]);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const question = input.replace(/\s+/g, " ").trim();
    if (!question || question.length > MAX_QUESTION || inFlight.current) return;
    setInput("");
    void send({ question }, question);
  };

  const reset = () => {
    abortRef.current?.abort();
    inFlight.current = false;
    setPending(false);
    setMessages([]);
    setSession(null);
    setFailure(null);
    setAnnouncement("Conversation cleared.");
    clearConversation();
    inputRef.current?.focus();
  };

  const status = pending
    ? { text: "receiving", tone: "text-[#c4f04a]" }
    : failure?.kind === "quota"
      ? { text: "resting", tone: "text-amber-300" }
      : failure?.kind === "offline"
        ? { text: "offline", tone: "text-white/50" }
        : failure
          ? { text: "signal lost", tone: "text-[#ff9b8c]" }
          : { text: "signal locked", tone: "text-[#c4f04a]" };

  const empty = messages.length === 0;

  return (
    <dialog
      ref={dialogRef}
      id={DIALOG_ID}
      className="ai-dialog"
      aria-labelledby="rak3xh-ai-title"
      aria-describedby="rak3xh-ai-desc"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        // Keep Tab cycling inside the dialog (the browser would otherwise move focus to its own UI).
        if (e.key !== "Tab") return;
        const focusable = Array.from(
          e.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex='-1'])"),
        ).filter((el) => el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ai-panel absolute inset-0 flex flex-col overflow-hidden bg-[#0c0f14] text-[#eceff3] sm:inset-y-3 sm:right-3 sm:left-auto sm:w-[min(40rem,calc(100vw-1.5rem))] sm:rounded-[1.5rem] sm:border sm:border-white/10 sm:shadow-[0_40px_90px_-30px_rgb(0_0_0/0.85)]">
        <div aria-hidden="true" className="grid-bg pointer-events-none absolute inset-0 opacity-70 [--grid:rgb(255_255_255/0.05)]" />
        <div
          aria-hidden="true"
          className="ai-glow pointer-events-none absolute -top-40 -right-32 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgb(196_240_74/0.2),transparent_65%)] blur-2xl"
        />

        {/* Header */}
        <header className="relative flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo className="ai-lock h-6 text-white" />
            <span aria-hidden="true" className="h-6 w-px bg-white/15" />
            <div className="min-w-0">
              <h2 id="rak3xh-ai-title" className="font-display text-[1.05rem] leading-tight font-semibold tracking-[-0.02em]">
                RAK3XH AI
              </h2>
              <p className={`flex items-center gap-1.5 font-mono text-[0.68rem] ${status.tone}`}>
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
                {status.text}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {!empty ? (
              <button
                type="button"
                onClick={reset}
                className="h-9 rounded-lg px-3 font-mono text-[0.72rem] text-white/60 transition-colors hover:bg-white/10 hover:text-white"
              >
                clear
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close RAK3XH AI"
              className="grid h-9 w-9 place-items-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <CloseIcon />
            </button>
          </div>
        </header>

        {/* Transcript */}
        <div ref={scrollRef} className="relative flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
          {empty ? (
            <section aria-labelledby="rak3xh-ai-intro" className="ai-intro">
              <p className="font-mono text-[0.72rem] text-[#c4f04a]">{"// signal lock"}</p>
              <h3 id="rak3xh-ai-intro" className="display mt-3 text-[clamp(2rem,6vw,2.75rem)] leading-[0.98]">
                Ask about Rakesh&apos;s work.
              </h3>
              <p className="mt-3 max-w-md leading-relaxed text-white/65">
                Answers come only from his public portfolio: experience, skills, projects, achievements and contact details.
              </p>
              <p className="mt-8 font-mono text-[0.7rem] text-white/45">{"// try asking"}</p>
              <ul className="mt-3 grid gap-2">
                {SUGGESTIONS.map((s, i) => (
                  <li key={s.id} className="ai-fade" style={{ animationDelay: `${120 + i * 60}ms` }}>
                    <button
                      type="button"
                      onClick={() => void send({ suggestion: s.id }, s.label)}
                      disabled={pending}
                      className="group flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-[0.95rem] text-white/85 transition-colors hover:border-[#c4f04a]/50 hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
                    >
                      {s.label}
                      <ArrowRight size={14} className="shrink-0 text-white/40 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-[#c4f04a]" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <ol className="space-y-7" aria-label="Conversation" aria-busy={pending}>
            {messages.map((m) => (
              <li key={m.id} className={m.role === "user" ? "ai-fade" : undefined}>
                <p className={`font-mono text-[0.7rem] tracking-[0.04em] ${m.role === "user" ? "text-white/45" : "text-[#c4f04a]"}`}>
                  {m.role === "user" ? "// YOU" : "// RAK3XH.AI"}
                </p>
                {m.role === "user" ? (
                  <p className="mt-1.5 font-display text-[1.15rem] leading-snug font-semibold tracking-[-0.015em] break-words text-white">{m.text}</p>
                ) : (
                  <div className="mt-2">
                    <AssistantAnswer message={m} onNavigate={onClose} />
                  </div>
                )}
              </li>
            ))}

            {pending ? (
              <li className="ai-fade">
                <p className="font-mono text-[0.7rem] tracking-[0.04em] text-[#c4f04a]">{"// RAK3XH.AI"}</p>
                <p className="mt-2 flex items-center gap-3 font-mono text-[0.8rem] text-white/60">
                  <SignalBars className="text-[#c4f04a]" />
                  Receiving signal…
                </p>
              </li>
            ) : null}

            {failure ? (
              <li className="ai-fade">
                <div
                  className={`rounded-xl border p-4 ${
                    failure.kind === "quota"
                      ? "border-amber-300/30 bg-amber-300/[0.06]"
                      : failure.kind === "offline"
                        ? "border-white/15 bg-white/[0.04]"
                        : "border-[#ff8a7a]/30 bg-[#ff8a7a]/[0.06]"
                  }`}
                >
                  <p className="font-mono text-[0.7rem] text-white/50">
                    {failure.kind === "quota" ? "// resting" : failure.kind === "limited" ? "// slow down" : failure.kind === "offline" ? "// offline" : "// signal lost"}
                  </p>
                  <p className="mt-1.5 leading-relaxed text-white/85">{failure.message}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {failure.retry ? (
                      <button
                        type="button"
                        onClick={() => failure.retry && void send(failure.retry, failure.label, true)}
                        className="h-9 rounded-lg bg-[#c4f04a] px-3.5 text-[0.85rem] font-semibold text-[#0c0f14] transition-opacity hover:opacity-90"
                      >
                        Try again
                      </button>
                    ) : null}
                    <Link
                      href="/#contact"
                      onClick={onClose}
                      className="inline-flex h-9 items-center rounded-lg border border-white/20 px-3.5 text-[0.85rem] text-white/85 transition-colors hover:border-white/60"
                    >
                      Contact form
                    </Link>
                  </div>
                </div>
              </li>
            ) : null}
          </ol>
        </div>

        {/* Composer */}
        <form onSubmit={submit} className="relative border-t border-white/10 bg-[#0c0f14]/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
          <div className="flex items-end gap-2 rounded-2xl border border-white/15 bg-white/[0.04] p-1.5 pl-3.5 transition-colors focus-within:border-[#c4f04a]/70">
            <label htmlFor="rak3xh-ai-input" className="sr-only">
              Ask RAK3XH AI about Rakesh
            </label>
            <textarea
              id="rak3xh-ai-input"
              ref={inputRef}
              rows={1}
              value={input}
              maxLength={MAX_QUESTION}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder="Ask about his experience, skills or projects…"
              className="max-h-32 min-h-[2.5rem] flex-1 resize-none bg-transparent py-2 text-[0.98rem] text-white outline-none placeholder:text-white/35 [field-sizing:content]"
            />
            <button
              type="submit"
              disabled={pending || !input.trim()}
              aria-label="Send question"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#c4f04a] text-[#0c0f14] transition-[opacity,transform] hover:-translate-y-px disabled:translate-y-0 disabled:opacity-35"
            >
              {pending ? <SignalBars /> : <SendIcon />}
            </button>
          </div>
          <div className="mt-2 flex items-start justify-between gap-3 px-1">
            <p id="rak3xh-ai-desc" className="font-mono text-[0.66rem] leading-relaxed text-white/40">
              Public portfolio info only. Questions are processed by Groq, so please don&apos;t share personal details.
            </p>
            <span aria-hidden="true" className="shrink-0 font-mono text-[0.66rem] text-white/35">
              {input.length}/{MAX_QUESTION}
            </span>
          </div>
        </form>

        <p role="status" aria-live="polite" className="sr-only">
          {announcement}
        </p>
      </div>
    </dialog>
  );
}
