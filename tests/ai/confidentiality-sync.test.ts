import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PROHIBITED_NAME_PATTERNS_B64, RESUME_ONLY_PATTERNS_B64 } from "@/lib/ai/prohibited";

/** The runtime validator and the repository gate must use the same lists. */
test("lib/ai/prohibited.ts and scripts/verify-confidential.mjs use identical encoded lists", () => {
  const gate = readFileSync("scripts/verify-confidential.mjs", "utf8");
  for (const b64 of [...PROHIBITED_NAME_PATTERNS_B64, ...RESUME_ONLY_PATTERNS_B64]) {
    assert.ok(gate.includes(`"${b64}"`), `gate is missing ${b64}`);
  }
});
