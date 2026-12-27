"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import type { AssistantRequest } from "@/components/ai/assistant-dialog";
import { ENTRY_ATTRIBUTE, OPEN_ASSISTANT_EVENT, type OpenAssistantDetail } from "@/lib/ai/ui/events";

/**
 * RAK3XH AI launcher. Tiny by design: the dialog (and everything it needs)
 * is a separate chunk, fetched on first open or prefetched on hover/focus.
 *
 * It owns the single dialog for the whole site. In-page entry points (the
 * hero console) open it through OPEN_ASSISTANT_EVENT; while one of them is on
 * screen this floating button steps aside so the two never compete.
 */

const loadDialog = () => import("@/components/ai/assistant-dialog");
const AssistantDialog = dynamic(loadDialog, { ssr: false });

export function AssistantLauncher() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [request, setRequest] = useState<AssistantRequest | null>(null);
  // The home page has an in-hero entry point; assume it is visible until measured.
  const [entryVisible, setEntryVisible] = useState(pathname === "/");
  const buttonRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const requestId = useRef(0);

  const openDialog = useCallback((detail: OpenAssistantDetail = {}) => {
    const active = document.activeElement;
    returnFocus.current = active instanceof HTMLElement && active !== document.body ? active : null;
    if (detail.suggestion || detail.question) setRequest({ id: ++requestId.current, ...detail });
    setLoaded(true);
    setOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setOpen(false);
    // Return focus to whatever opened the dialog, or to this button.
    requestAnimationFrame(() => {
      const target = returnFocus.current;
      if (target?.isConnected && !target.closest("[inert]")) target.focus();
      else buttonRef.current?.focus();
    });
  }, []);

  // Warm up: once the page has settled (after the hero entrance) and the
  // browser is idle, load the dialog and mount it closed, so the first open
  // is as quick as every later one. Still not part of the initial load.
  useEffect(() => {
    let idle = 0;
    const timer = window.setTimeout(() => {
      const warm = () => void loadDialog().then(() => setLoaded(true));
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(warm, { timeout: 2_000 });
      else warm();
    }, 3_500);
    return () => {
      window.clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, []);

  // Ctrl/⌘ + K toggles the assistant.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) closeDialog();
        else openDialog();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, openDialog, closeDialog]);

  // In-page entry points ask the launcher to open the dialog.
  useEffect(() => {
    const onOpen = (e: Event) => openDialog((e as CustomEvent<OpenAssistantDetail>).detail ?? {});
    window.addEventListener(OPEN_ASSISTANT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_ASSISTANT_EVENT, onOpen);
  }, [openDialog]);

  // Hide the floating button while an in-page entry point is on screen.
  useEffect(() => {
    const entry = document.querySelector(`[${ENTRY_ATTRIBUTE}]`);
    if (!entry || typeof IntersectionObserver === "undefined") {
      // Deferred so the state update never runs synchronously inside the effect.
      const id = requestAnimationFrame(() => setEntryVisible(false));
      return () => cancelAnimationFrame(id);
    }
    const observer = new IntersectionObserver(([e]) => setEntryVisible(e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    observer.observe(entry);
    return () => observer.disconnect();
  }, [pathname]);

  const hidden = open || entryVisible;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => openDialog()}
        onPointerEnter={() => void loadDialog()}
        onFocus={() => void loadDialog()}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={loaded ? "rak3xh-ai-dialog" : undefined}
        inert={hidden}
        data-hidden={hidden || undefined}
        className="ai-launcher group fixed right-4 bottom-4 z-[60] flex h-12 items-center gap-3 rounded-full border border-white/15 bg-[#0c0f14] pr-4 pl-3 text-[#eceff3] shadow-[0_18px_40px_-16px_rgb(0_0_0/0.6)] transition-[transform,opacity,border-color,box-shadow] duration-500 ease-out-expo hover:-translate-y-0.5 hover:border-[#c4f04a]/60 hover:shadow-[0_18px_44px_-14px_rgb(196_240_74/0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c4f04a] active:translate-y-0 active:scale-[0.98] data-[hidden]:pointer-events-none data-[hidden]:translate-y-3 data-[hidden]:opacity-0 sm:right-6 sm:bottom-6"
      >
        <span aria-hidden="true" className="relative grid h-7 w-7 place-items-center">
          <span className="pulse-dot absolute h-2 w-2 rounded-full bg-[#c4f04a] [--glow:rgb(196_240_74/0.45)]" />
          <span className="absolute inset-0 rounded-full border border-[#c4f04a]/30" />
        </span>
        <BrandLogo className="h-4 text-[#eceff3]" />
        <span className="font-mono text-[0.74rem] tracking-[0.06em]">ASK RAK3XH AI</span>
        <kbd aria-hidden="true" className="hidden rounded border border-white/15 px-1.5 py-0.5 font-mono text-[0.66rem] text-white/50 lg:inline">
          Ctrl K
        </kbd>
      </button>
      {loaded ? <AssistantDialog open={open} onClose={closeDialog} request={request} /> : null}
    </>
  );
}
