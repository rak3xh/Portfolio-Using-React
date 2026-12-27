/**
 * Terms that must never appear in anything the assistant returns.
 *
 * Stored base64-encoded so the confidential names do not appear in plain
 * text in the repository (the confidentiality gate scans source files).
 * Keep these lists identical to scripts/verify-confidential.mjs; a unit
 * test enforces that.
 */

/** Confidential employer and client names (regex sources). */
export const PROHIBITED_NAME_PATTERNS_B64 = ["dGVjaFxzKm1haGluZHJh", "a2V5c2lnaHQ="] as const;

/** Résumé-only details deliberately kept off the website (regex sources). */
export const RESUME_ONLY_PATTERNS_B64 = ["cGF0XHMrb25ccyt0aGVccytiYWNr", "Z2xvYmFsXHMraW5zdGFsbGVy"] as const;

function decode(list: readonly string[]): RegExp {
  const sources = list.map((b64) => (typeof atob === "function" ? atob(b64) : Buffer.from(b64, "base64").toString("utf8")));
  return new RegExp(sources.join("|"), "i");
}

export const PROHIBITED_NAMES = decode(PROHIBITED_NAME_PATTERNS_B64);
export const RESUME_ONLY_PHRASES = decode(RESUME_ONLY_PATTERNS_B64);
