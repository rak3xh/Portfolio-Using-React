"use client";

import { useEffect, useRef } from "react";

/**
 * The hero portrait frame. On a fine pointer (and only when motion is
 * allowed) it leans very slightly towards the cursor and the photo drifts
 * against it, giving the frame depth. Pointer position is written to CSS
 * custom properties once per frame; the CSS transition does the smoothing.
 */
export function PortraitSignal({ className = "", children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let rect: DOMRect | null = null;

    const set = (x: number, y: number) => {
      el.style.setProperty("--px", x.toFixed(3));
      el.style.setProperty("--py", y.toFixed(3));
    };
    const onEnter = () => {
      if (!fine.matches || reduce.matches) return;
      rect = el.getBoundingClientRect();
      el.dataset.tilt = "on";
    };
    const onMove = (e: PointerEvent) => {
      if (!rect || frame) return;
      const { clientX, clientY } = e;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!rect) return;
        set(((clientX - rect.left) / rect.width) * 2 - 1, ((clientY - rect.top) / rect.height) * 2 - 1);
      });
    };
    const onLeave = () => {
      rect = null;
      cancelAnimationFrame(frame);
      frame = 0;
      delete el.dataset.tilt;
      set(0, 0);
    };

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={ref} className={`hero-portrait ${className}`}>
      {children}
    </div>
  );
}
