"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

/**
 * RAK3XH AI launcher. Tiny by design: the dialog (and everything it needs)
 * is a separate chunk, fetched on first open or prefetched on hover/focus.
 */

const loadDialog = () => import("@/components/ai/assistant-dialog");
const AssistantDialog = dynamic(loadDialog, { ssr: false });

export function AssistantLauncher() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const openDialog = useCallback(() => {
    setLoaded(true);
    setOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setOpen(false);
    // Restore focus to the launcher once the dialog has closed.
    requestAnimationFrame(() => buttonRef.current?.focus());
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

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={openDialog}
        onPointerEnter={() => void loadDialog()}
        onFocus={() => void loadDialog()}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={loaded ? "rak3xh-ai-dialog" : undefined}
        className={`ai-launcher group fixed right-4 bottom-4 z-[60] flex h-12 items-center gap-3 rounded-full border border-white/15 bg-[#0c0f14] pr-4 pl-3 text-[#eceff3] shadow-[0_18px_40px_-16px_rgb(0_0_0/0.6)] transition-[transform,border-color,box-shadow] duration-500 ease-out-expo hover:-translate-y-0.5 hover:border-[#c4f04a]/60 hover:shadow-[0_18px_44px_-14px_rgb(196_240_74/0.35)] sm:right-6 sm:bottom-6 ${
          open ? "pointer-events-none opacity-0" : ""
        }`}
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
      {loaded ? <AssistantDialog open={open} onClose={closeDialog} /> : null}
    </>
  );
}
