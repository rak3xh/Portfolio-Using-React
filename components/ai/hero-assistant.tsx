"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, SendIcon } from "@/components/icons";
import { SUGGESTIONS } from "@/content/ai/faq";
import { ENTRY_ATTRIBUTE, openAssistant, type OpenAssistantDetail } from "@/lib/ai/ui/events";
import { HERO_T, TRANSMIT_MS, TYPE_T, heroClockOrigin, untilHeroTime } from "@/lib/motion/hero-timeline";

/**
 * RAK3XH AI hero terminal ("transmission"). It docks onto the portrait in the
 * hero and only hands requests to the dialog owned by the launcher
 * (assistant-launcher.tsx): it never talks to the API itself.
 *
 * Motion: the entrance (power-on, meter, rows, input) is CSS driven by the
 * hero timeline (lib/motion/hero-timeline.ts). This component adds the parts
 * that need JavaScript, synced to the same clock: the status text and the
 * typed headline. It also owns the pointer light, the magnetic send key and
 * the transmit feedback. The server render is the final, resting state.
 */

const QUESTIONS = ["build", "cpp", "projects"];
const HEADLINE_WORDS = ["C++ experience.", "projects.", "achievements.", "work."];
const FINAL_WORD = HEADLINE_WORDS[HEADLINE_WORDS.length - 1];
const MAX_QUESTION = 500;
const STATUS = { acquiring: "acquiring signal…", locked: "signal locked", transmitting: "transmitting…" } as const;
type Phase = keyof typeof STATUS;

const prefetchDialog = () => void import("@/components/ai/assistant-dialog");
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export function HeroAssistant() {
  const questions = QUESTIONS.flatMap((id) => SUGGESTIONS.filter((s) => s.id === id));
  const [word, setWord] = useState(FINAL_WORD);
  const [typing, setTyping] = useState(false);
  const [phase, setPhase] = useState<Phase>("locked");
  const [firing, setFiring] = useState<string | null>(null);
  const [value, setValue] = useState("");

  const timers = useRef<number[]>([]);
  const rootRef = useRef<HTMLElement>(null);
  const lightRef = useRef<HTMLSpanElement>(null);
  const magnetRef = useRef<HTMLSpanElement>(null);
  const pulseRef = useRef<HTMLSpanElement>(null);
  const meterRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pointer = useRef<{ rect: DOMRect; send: DOMRect; frame: number } | null>(null);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, Math.max(0, ms)));
  };

  // Entrance, synced to the hero clock: acquire → lock, then type each topic once and settle on "work.".
  useEffect(() => {
    const ids = timers.current;
    let live = true;
    const at = (fn: () => void, ms: number) => ids.push(window.setTimeout(() => live && fn(), Math.max(0, ms)));

    if (!reducedMotion()) {
      void heroClockOrigin().then((origin) => {
        if (!live || origin === null) return;
        const until = (t: number) => untilHeroTime(origin, t);

        if (until(HERO_T.lock) > 0) {
          at(() => setPhase("acquiring"), 0);
          at(() => setPhase("locked"), until(HERO_T.lock));
        }
        if (until(HERO_T.typing) <= 0) return; // hydrated late: keep the resting headline

        at(() => {
          setWord("");
          setTyping(true);
        }, 0);
        let t = until(HERO_T.typing);
        HEADLINE_WORDS.forEach((w, i) => {
          for (let c = 1; c <= w.length; c++) {
            t += TYPE_T.char;
            const part = w.slice(0, c);
            at(() => setWord(part), t);
          }
          if (i === HEADLINE_WORDS.length - 1) return;
          t += TYPE_T.hold;
          for (let c = w.length - 1; c >= 0; c--) {
            t += TYPE_T.erase;
            const part = w.slice(0, c);
            at(() => setWord(part), t);
          }
          t += TYPE_T.gap;
        });
        at(() => setTyping(false), t + 300);
      });
    }
    return () => {
      live = false;
      ids.forEach(clearTimeout);
      if (pointer.current) cancelAnimationFrame(pointer.current.frame);
    };
  }, []);

  /* ------------------------------------------------------------------ */
  /* Pointer: a light that follows the cursor inside the terminal and     */
  /* along its rim, and a send key that leans towards the cursor.         */
  /* ------------------------------------------------------------------ */

  const onPointerEnter = () => {
    prefetchDialog();
    const root = rootRef.current;
    const send = magnetRef.current?.parentElement;
    if (!root || !send || !finePointer() || reducedMotion()) return;
    pointer.current = { rect: root.getBoundingClientRect(), send: send.getBoundingClientRect(), frame: 0 };
    root.dataset.pointer = "on";
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = pointer.current;
    if (!p || p.frame) return;
    const { clientX, clientY } = e;
    p.frame = requestAnimationFrame(() => {
      p.frame = 0;
      const root = rootRef.current;
      if (!root || pointer.current !== p) return;
      const x = clientX - p.rect.left;
      const y = clientY - p.rect.top;
      root.style.setProperty("--lx", `${x}px`);
      root.style.setProperty("--ly", `${y}px`);
      if (lightRef.current) lightRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;

      // Magnetic send key: within ~90px it leans up to 5px towards the pointer.
      const dx = clientX - (p.send.left + p.send.width / 2);
      const dy = clientY - (p.send.top + p.send.height / 2);
      const dist = Math.hypot(dx, dy);
      const pull = dist < 90 ? (1 - dist / 90) * 0.35 : 0;
      const mx = Math.max(-5, Math.min(5, dx * pull));
      const my = Math.max(-5, Math.min(5, dy * pull));
      if (magnetRef.current) magnetRef.current.style.transform = pull ? `translate3d(${mx}px, ${my}px, 0)` : "";
    });
  };

  const onPointerLeave = () => {
    const p = pointer.current;
    if (p) cancelAnimationFrame(p.frame);
    pointer.current = null;
    if (rootRef.current) delete rootRef.current.dataset.pointer;
    if (magnetRef.current) magnetRef.current.style.transform = "";
  };

  /* ------------------------------------------------------------------ */
  /* Transmit: immediate feedback, then hand over to the dialog.          */
  /* ------------------------------------------------------------------ */

  const fire = (key: string, detail: OpenAssistantDetail) => {
    if (firing) return;
    if (reducedMotion()) {
      openAssistant(detail);
      return;
    }
    setFiring(key);
    setPhase("transmitting");
    pulseRef.current?.animate(
      [
        { transform: "translateX(-100%)", opacity: 1 },
        { transform: "translateX(100%)", opacity: 0.2 },
      ],
      { duration: 520, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
    // The meter carries the transmission: a quick wave through the bars.
    meterRef.current?.querySelectorAll("span").forEach((bar, i) =>
      bar.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(0.35)" }, { transform: "scaleY(1)" }], {
        duration: 300,
        delay: i * 55,
        iterations: 2,
        easing: "ease-in-out",
      }),
    );
    later(() => openAssistant(detail), TRANSMIT_MS);
    later(() => {
      setFiring(null);
      setPhase("locked");
    }, 760);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const question = value.replace(/\s+/g, " ").trim().slice(0, MAX_QUESTION);
    if (!question) {
      openAssistant();
      return;
    }
    if (!reducedMotion()) {
      // The typed text leaves along the signal path before the dialog takes over.
      inputRef.current?.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: "translateX(18px)", opacity: 0 },
        ],
        { duration: 160, easing: "cubic-bezier(0.4, 0, 1, 1)" },
      );
      later(() => setValue(""), 150);
    } else {
      setValue("");
    }
    fire("typed", { question });
  };

  return (
    <div className="ai-terminal-wrap relative">
      <span aria-hidden="true" className="ai-shadow" />
      <section
        ref={rootRef}
        {...{ [ENTRY_ATTRIBUTE]: "" }}
        data-phase={phase}
        aria-labelledby="hero-ai-title"
        onPointerEnter={onPointerEnter}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onFocus={prefetchDialog}
        className="ai-terminal ai-power relative isolate overflow-hidden rounded-[1.35rem] border border-white/10 bg-[#0b0e12] text-[#eceff3]"
      >
        <span aria-hidden="true" className="ai-power-line" />
        <span aria-hidden="true" className="ai-entry-edge" />
        <span aria-hidden="true" className="ai-ambient" />
        <span aria-hidden="true" className="ai-light-clip">
          <span ref={lightRef} className="ai-light" />
        </span>
        <span aria-hidden="true" className="ai-rim" />

        {/* Status bar */}
        <div className="ai-boot ai-status relative flex items-center justify-between gap-3 border-b border-white/[0.07] py-2 pr-2 pl-4 sm:pl-5">
          <p className="flex min-w-0 items-center gap-1.5 font-mono text-[0.68rem] tracking-[0.04em] min-[400px]:gap-2 min-[400px]:tracking-[0.08em]">
            <span aria-hidden="true" className="grid h-3 w-3 place-items-center">
              <span className="ai-entry-dot h-1.5 w-1.5 rounded-full bg-[#c4f04a] [--glow:rgb(196_240_74/0.5)]" />
            </span>
            <span className="text-white/90">RAK3XH.AI</span>
            <span ref={meterRef} aria-hidden="true" className="ai-meter">
              <span style={{ ["--i" as string]: 0 }} />
              <span style={{ ["--i" as string]: 1 }} />
              <span style={{ ["--i" as string]: 2 }} />
              <span style={{ ["--i" as string]: 3 }} />
            </span>
            <span key={phase} className="ai-status-text truncate text-[#c4f04a]">
              {STATUS[phase]}
            </span>
          </p>
          <button
            type="button"
            onClick={() => openAssistant()}
            aria-haspopup="dialog"
            aria-label="Open RAK3XH AI"
            className="flex h-8 shrink-0 items-center gap-2 rounded-lg px-2 font-mono text-[0.66rem] text-white/50 transition-colors duration-200 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#c4f04a] active:bg-white/[0.09]"
          >
            <kbd className="hidden rounded border border-white/12 px-1.5 py-px font-mono text-[0.6rem] text-white/45 lg:inline">Ctrl K</kbd>
            <ArrowUpRight size={14} className="transition-transform duration-200 ease-out-expo group-hover:-translate-y-px" />
          </button>
          <span aria-hidden="true" className="ai-divider-track">
            <span ref={pulseRef} className="ai-divider-pulse" />
          </span>
        </div>

        {/* Headline */}
        <div className="px-4 pt-4 sm:px-5 sm:pt-5">
          <h2 id="hero-ai-title" className="font-display text-[clamp(1.5rem,2.35vw,2.05rem)] leading-[1.06] font-semibold tracking-[-0.03em]">
            <span className="sr-only">Ask RAK3XH AI about my work</span>
            <span aria-hidden="true" className="ai-headline-mask block">
              <span className="ai-headline block text-white/45">Ask about my</span>
            </span>
            <span aria-hidden="true" className="block min-h-[1.06em] text-white">
              {word}
              <span className="ai-caret-on">
                <span className={`ai-caret-bar ${typing ? "ai-caret-live" : "ai-caret-rest"}`} />
              </span>
            </span>
          </h2>
        </div>

        {/* Suggested questions */}
        <ul className="mt-3 px-2 sm:px-3" aria-label="Suggested questions">
          {questions.map((q, i) => (
            <li key={q.id} className="ai-row relative" style={{ ["--i" as string]: i }}>
              {i > 0 ? <span aria-hidden="true" className="ai-row-rule" /> : null}
              <button
                type="button"
                onClick={() => fire(q.id, { suggestion: q.id })}
                aria-haspopup="dialog"
                aria-label={`Ask RAK3XH AI: ${q.label}`}
                data-firing={firing === q.id || undefined}
                className="ai-q group relative flex w-full items-center overflow-hidden rounded-lg px-2 py-2.5 text-left transition-[background-color,transform] duration-200 ease-out-expo hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#c4f04a] active:scale-[0.985] sm:px-2.5"
              >
                <span aria-hidden="true" className="ai-q-fill" />
                <span aria-hidden="true" className="ai-q-bar" />
                <span className="ai-q-body relative flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                  <span aria-hidden="true" className="font-mono text-[0.68rem] text-[#c4f04a]/55 transition-colors duration-200 group-hover:text-[#c4f04a]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 text-[0.875rem] leading-snug text-white/75 transition-colors duration-200 group-hover:text-white sm:text-[0.93rem]">
                    {q.label}
                  </span>
                </span>
                <ArrowRight
                  size={14}
                  className="ai-q-arrow relative ml-2 shrink-0 text-white/25 transition-[transform,color] duration-200 ease-out-expo group-hover:translate-x-1 group-hover:text-[#c4f04a]"
                />
              </button>
            </li>
          ))}
        </ul>

        {/* Own question */}
        <form
          onSubmit={submit}
          data-firing={firing === "typed" || undefined}
          className="ai-input ai-input-in m-2 mt-1.5 flex h-12 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] pr-1.5 pl-3.5 transition-[border-color,background-color] duration-200 focus-within:border-[#c4f04a]/60 focus-within:bg-white/[0.05] sm:m-3 sm:mt-2"
        >
          <span aria-hidden="true" className="ai-prompt font-mono text-[0.9rem] text-[#c4f04a]">
            &gt;
          </span>
          <label htmlFor="hero-ai-input" className="sr-only">
            Ask RAK3XH AI your own question
          </label>
          <input
            ref={inputRef}
            id="hero-ai-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={MAX_QUESTION}
            autoComplete="off"
            enterKeyHint="send"
            placeholder="Or type your own question…"
            className="min-w-0 flex-1 bg-transparent text-[0.95rem] text-white outline-none placeholder:text-white/35"
          />
          <button
            type="submit"
            aria-label="Send question to RAK3XH AI"
            className="ai-send relative grid h-9 w-9 shrink-0 place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c4f04a]"
          >
            <span
              ref={magnetRef}
              className="ai-magnet grid h-9 w-9 place-items-center rounded-lg bg-[#c4f04a] text-[#0c0f14]"
            >
              <SendIcon />
            </span>
          </button>
        </form>
      </section>
    </div>
  );
}
