/**
 * TRANSMISSION: the hero's entrance as one timeline.
 *
 * Every step of the home page hero is timed from here. CSS reads these as
 * custom properties (heroTimelineStyle, set on the hero <section>), and the
 * JavaScript parts of the terminal (status text, typing) read the same
 * numbers and sync to the real start of the CSS animations (heroClockOrigin),
 * so the sequence stays exact even if hydration happens late.
 *
 * Times are milliseconds from the moment the hero first renders.
 */
export const HERO_T = {
  grid: 0, // the grid emerges
  signal: 80, // the chip's signal dot activates
  name: 160, // "Rakesh" rises; "Mondal" follows by nameStep
  nameStep: 90,
  period: 720, // the accent period lands last
  role: 440,
  details: 560, // intro, actions and stack follow at detailsStep
  detailsStep: 80,

  portrait: 300, // portrait settles with depth
  scan: 420, // scan line draws the veil back (scanDur)
  scanDur: 1150,
  corners: 1380, // frame corners lock in, cornerStep apart
  cornerStep: 45,
  tag: 1500,

  power: 1480, // terminal: hairline expands, then the panel opens (powerOpen)
  powerOpen: 1680,
  status: 2000, // "acquiring signal…": meter bars fill until lock
  lock: 2650, // "signal locked" + a pulse along the divider
  headline: 2120, // "Ask about my" rises
  typing: 2480, // the topic word starts typing
  rows: 2260, // suggested questions, rowStep apart
  rowStep: 70,
  input: 2520,
  prompt: 2760, // the input prompt caret activates
} as const;

/** Typing rhythm for the headline topic (ms). */
export const TYPE_T = { char: 48, hold: 950, erase: 22, gap: 200 } as const;

/** Interaction feedback: how long the transmit beat lasts before the dialog takes over. */
export const TRANSMIT_MS = 180;

export function heroTimelineStyle(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(HERO_T)) vars[`--t-${k}`] = `${v}ms`;
  return vars;
}

/**
 * Resolves to the document-timeline time at which the hero's CSS entrance
 * started, or null when there is no entrance (reduced motion, or no hero).
 */
export async function heroClockOrigin(): Promise<number | null> {
  const stage = document.querySelector<HTMLElement>("[data-hero-stage]");
  const clock = stage?.getAnimations().find((a) => (a as CSSAnimation).animationName === "hero-clock");
  if (!clock) return null;
  try {
    await clock.ready;
  } catch {
    return null; // cancelled (e.g. navigated away)
  }
  return typeof clock.startTime === "number" ? clock.startTime : null;
}

/** Milliseconds from now until timeline time `t` (negative when it has passed). */
export function untilHeroTime(origin: number, t: number): number {
  return origin + t - (document.timeline.currentTime as number);
}
