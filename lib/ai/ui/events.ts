/**
 * Browser-only signal used by in-page entry points (the hero terminal) to open
 * the RAK3XH AI dialog owned by the launcher in the root layout. A suggestion
 * or a typed question is then sent by the dialog through its normal path.
 */
export const OPEN_ASSISTANT_EVENT = "rak3xh-ai:open";

export type OpenAssistantDetail = { suggestion?: string; question?: string };

export function openAssistant(detail: OpenAssistantDetail = {}) {
  window.dispatchEvent(new CustomEvent<OpenAssistantDetail>(OPEN_ASSISTANT_EVENT, { detail }));
}

/** Marks the in-page entry point; the floating launcher stays hidden while it is on screen. */
export const ENTRY_ATTRIBUTE = "data-ai-entry";
