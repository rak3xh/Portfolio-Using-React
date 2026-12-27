"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { GitHubIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme-toggle";
import { site } from "@/content/site";

const nav = [
  { href: "/#work", label: "Work", match: "/work" },
  { href: "/experience", label: "Experience", match: "/experience" },
  { href: "/#skills", label: "Skills", match: null },
  { href: "/#about", label: "About", match: null },
  { href: "/#contact", label: "Contact", match: null },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close the mobile menu whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (match: string | null) => !!match && pathname.startsWith(match);

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${
          scrolled || open ? "border-line bg-bg/85 backdrop-blur-xl" : "border-transparent bg-bg"
        }`}
      >
        <div className="shell flex h-16 items-center justify-between gap-4">
          <Link href="/" className="group flex items-center gap-3" aria-label={`${site.name}, home`}>
            <BrandLogo className="h-7 text-fg transition-transform duration-500 ease-out-expo group-hover:scale-105" />
            <span aria-hidden="true" className="h-5 w-px bg-line-strong" />
            <span className="font-display text-[1.05rem] font-semibold tracking-[-0.02em]">Rakesh Mondal</span>
          </Link>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-0.5 rounded-full border border-line bg-surface/70 p-1 shadow-card">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.match) ? "page" : undefined}
                    className="inline-flex h-8 items-center rounded-full px-3.5 text-[0.86rem] text-fg-2 transition-colors duration-200 hover:bg-surface-2 hover:text-fg aria-[current=page]:bg-fg aria-[current=page]:text-bg"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1">
            <a
              href={site.links.github}
              className="hidden h-10 w-10 items-center justify-center rounded-lg text-fg-2 transition-colors hover:bg-surface hover:text-fg sm:inline-flex"
              aria-label="GitHub profile"
              title="GitHub"
            >
              <GitHubIcon />
            </a>
            <ThemeToggle />
            <Link
              href="/resume"
              aria-current={isActive("/resume") ? "page" : undefined}
              className="btn btn-primary ml-1 hidden h-9 px-3.5 text-[0.84rem] sm:inline-flex"
            >
              Résumé
            </Link>
            <button
              ref={buttonRef}
              type="button"
              className="ml-1 inline-flex h-10 items-center gap-2 rounded-lg px-2 font-mono text-[0.78rem] lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? "close" : "menu"}
              <span aria-hidden="true" className="relative block h-3 w-5">
                <span
                  className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${
                    open ? "top-1.5 rotate-45" : "top-0.5"
                  }`}
                />
                <span
                  className={`absolute left-0 h-px w-5 bg-current transition-transform duration-300 ${
                    open ? "top-1.5 -rotate-45" : "top-2.5"
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Outside <header>: its backdrop-filter would otherwise contain this fixed panel. */}
      <div
        id="mobile-menu"
        ref={panelRef}
        hidden={!open}
        className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-bg lg:hidden"
      >
        <nav aria-label="Mobile" className="shell flex min-h-full flex-col justify-between py-6">
          <ul>
            {[...nav, { href: "/resume", label: "Résumé", match: "/resume" }].map((item, i) => (
              <li key={item.href} className="border-b border-line">
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive(item.match) ? "page" : undefined}
                  className="flex items-baseline justify-between py-4"
                >
                  <span className="display text-4xl">{item.label}</span>
                  <span className="label">0{i + 1}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10 flex items-center justify-between">
            <p className="label">
              {site.role} · {site.location}
            </p>
            <a
              href={site.links.github}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line"
              aria-label="GitHub profile"
            >
              <GitHubIcon />
            </a>
          </div>
        </nav>
      </div>
    </>
  );
}
