import Image from "next/image";
import type { Project } from "@/content/projects";

/** Win32 messages actually handled by the applications in the repository. */
const win32Messages = [
  ["0x0001", "WM_CREATE", "create child controls"],
  ["0x0111", "WM_COMMAND", "compute denominations"],
  ["0x0100", "WM_KEYDOWN", "steer the snake"],
  ["0x0113", "WM_TIMER", "advance one tick"],
  ["0x000F", "WM_PAINT", "draw with GDI+"],
  ["0x0002", "WM_DESTROY", "post quit"],
] as const;

const dsaCounts = [
  { label: "LeetCode", value: 754 },
  { label: "GFG", value: 733 },
  { label: "Topics", value: 420 },
  { label: "Challenges", value: 18 },
] as const;

type Props = {
  project: Pick<Project, "cover" | "title">;
  sizes: string;
  /** Preload with high fetch priority: use only for the above-the-fold LCP image. */
  preload?: boolean;
  className?: string;
};

/**
 * Visual for a project. Each project gets its own treatment so the
 * showcase never looks like a row of identical cards.
 */
export function ProjectCover({ project, sizes, preload, className = "" }: Props) {
  const loadHints = preload ? ({ preload: true, fetchPriority: "high" } as const) : {};
  const { cover } = project;

  if (cover.kind === "image" && cover.image) {
    const framed = cover.frame === "window";
    return (
      <div className={`relative isolate overflow-hidden bg-surface-2 ${className}`}>
        <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
        <div className="flex h-full w-full items-center justify-center p-[5%] pt-[max(3.75rem,5%)]">
          {framed ? (
            <div className="w-full max-w-[52rem] overflow-hidden rounded-xl border border-line-strong bg-surface shadow-float">
              <div aria-hidden="true" className="flex items-center gap-1.5 border-b border-line px-3 py-2">
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="h-2 w-2 rounded-full bg-line-strong" />
                <span className="h-2 w-2 rounded-full bg-line-strong" />
              </div>
              <Image src={cover.image} alt={cover.alt} sizes={sizes} {...loadHints} placeholder="blur" className="block h-auto w-full" />
            </div>
          ) : (
            <Image
              src={cover.image}
              alt={cover.alt}
              sizes={sizes}
              {...loadHints}
              placeholder="blur"
              className="h-auto max-h-full w-auto max-w-full object-contain drop-shadow-[0_24px_30px_rgb(0_0_0/0.18)]"
            />
          )}
        </div>
      </div>
    );
  }

  if (cover.kind === "win32") {
    return (
      <div role="img" aria-label={cover.alt} className={`@container relative isolate overflow-hidden bg-surface-2 ${className}`}>
        <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
        <div className="flex h-full items-center justify-center p-[6cqw] pt-[max(3.75rem,6cqw)]">
          <div className="w-full overflow-hidden rounded-[1.6cqw] border border-line-strong bg-surface shadow-float">
            <div className="flex items-center justify-between border-b border-line bg-surface-2 px-[2.6cqw] py-[1.6cqw]">
              <span className="min-w-0 truncate font-mono text-[max(9px,2.1cqw)] text-fg-2">WndProc(hWnd, msg, wParam, lParam)</span>
              <span className="flex gap-[1.2cqw]" aria-hidden="true">
                <span className="h-[1.6cqw] w-[1.6cqw] rounded-[0.3cqw] border border-line-strong" />
                <span className="h-[1.6cqw] w-[1.6cqw] rounded-[0.3cqw] border border-line-strong" />
                <span className="h-[1.6cqw] w-[1.6cqw] rounded-[0.3cqw] bg-accent-fill" />
              </span>
            </div>
            <ul className="px-[2.6cqw] py-[1.4cqw] font-mono text-[max(9px,2.15cqw)]">
              {win32Messages.map(([hex, name, note]) => (
                <li
                  key={name}
                  className="grid grid-cols-[auto_1fr_auto] items-baseline gap-[2.4cqw] border-b border-line py-[1.15cqw] last:border-0"
                >
                  <span className="text-muted">{hex}</span>
                  <span className="font-medium text-fg">{name}</span>
                  <span className="text-accent">{note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    );
  }

  const max = Math.max(...dsaCounts.map((d) => d.value));
  return (
    <div
      role="img"
      aria-label={cover.alt}
      className={`@container relative isolate overflow-hidden bg-[#0c0f14] text-[#eceff3] ${className}`}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_10%,rgb(196_240_74/0.18),transparent_55%)]"
      />
      <div className="flex h-full flex-col justify-between gap-[3cqw] p-[6cqw]">
        <div className="flex items-baseline justify-end font-mono text-[max(9px,2cqw)] text-white/55">
          <span>Dec 2023 → Feb 2026</span>
        </div>
        <div>
          <p className="font-display text-[17cqw] leading-[0.85] font-bold tracking-[-0.04em]">1,925</p>
          <p className="mt-[1.2cqw] font-mono text-[max(9px,2.1cqw)] text-white/60">C++ solutions · 2,395 commits</p>
        </div>
        <ul className="space-y-[1.4cqw] font-mono text-[max(9px,2.05cqw)]">
          {dsaCounts.map((d) => (
            <li key={d.label} className="grid grid-cols-[14cqw_1fr_7cqw] items-center gap-[2cqw]">
              <span className="text-white/65">{d.label}</span>
              <span className="h-[1.2cqw] overflow-hidden rounded-full bg-white/10">
                <span className="block h-full rounded-full bg-[#c4f04a]" style={{ width: `${(d.value / max) * 100}%` }} />
              </span>
              <span className="text-right">{d.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
