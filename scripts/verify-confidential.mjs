#!/usr/bin/env node
/**
 * Confidentiality gate. Run after `npm run build` and before every deploy.
 *
 * Scans every project file (source, configuration, documentation, assets and
 * build output) for names that must never appear in website content.
 * The prohibited terms are stored base64-encoded so that this script does not
 * itself contain them in plain text.
 *
 * Exactly ONE file is exempt: the approved résumé PDF, published unchanged as
 * supplied by its owner. It is matched by exact path AND by SHA-256 hash, so a
 * modified or substituted file fails the check. Any other PDF fails, because
 * compressed PDF text cannot be cleared by a byte scan.
 *
 * Additional checks (added with RAK3XH AI; they only ever make the gate stricter):
 *  - résumé-only details that are deliberately kept off the website;
 *  - credential-shaped strings (API keys, private keys) anywhere except the
 *    git-ignored local secret files (.env*, .dev.vars*);
 *  - the AI knowledge sources (content/ai, lib/ai) must never reference the
 *    résumé PDF, so its text can never enter the assistant's knowledge.
 *
 * Keep the encoded lists identical to lib/ai/prohibited.ts (a unit test checks).
 *
 * Exit code 0 = pass, 1 = fail.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = process.cwd();
const decode = (list) => new RegExp(list.map((e) => Buffer.from(e, "base64").toString("utf8")).join("|"), "i");

const encoded = ["dGVjaFxzKm1haGluZHJh", "a2V5c2lnaHQ="]; // regex sources: confidential names
const pattern = decode(encoded);
const resumeOnlyEncoded = ["cGF0XHMrb25ccyt0aGVccytiYWNr", "Z2xvYmFsXHMraW5zdGFsbGVy"]; // regex sources: résumé-only details
const resumeOnlyPattern = decode(resumeOnlyEncoded);

// Credential shapes. Assembled from parts so this file does not match itself.
const credentialPattern = new RegExp(
  [
    "\\bgsk" + "_[A-Za-z0-9]{20,}",
    "\\bsk-(?:ant-)?[A-Za-z0-9_-]{20,}",
    "\\bre" + "_[A-Za-z0-9]{20,}",
    "\\bAKIA[0-9A-Z]{16}\\b",
    "-----BEGIN [A-Z ]*PRIV" + "ATE KEY-----",
  ].join("|"),
);
const LOCAL_SECRET_FILE = /^(\.env(\..*)?|\.dev\.vars(\..*)?)$/;
const EXAMPLE_FILE = /^\.env\.example$/;

const AI_SOURCE_DIRS = [join("content", "ai"), join("lib", "ai")];
const resumeReference = /Rakesh_Mondal_Resume|\/documents\/|\.pdf\b/i;

const APPROVED = {
  path: ["public", "documents", "Rakesh_Mondal_Resume.pdf"].join(sep),
  sha256: "5f616934febafc6948cf7ff451b7d8f44245e105201197974455bddd961bddc3",
};
const SKIP_DIRS = new Set(["node_modules", ".git", ".vercel"]);

const findings = [];
const resumeOnlyFindings = [];
const credentialFindings = [];
const aiSourceFindings = [];
const unapprovedPdfs = [];
let scanned = 0;
let approvedState = "missing";

function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (name === "cache" && full.includes(`.next${sep}`)) continue;
      walk(full);
      continue;
    }
    const rel = relative(root, full);
    const bytes = readFileSync(full);

    if (rel === APPROVED.path) {
      const hash = createHash("sha256").update(bytes).digest("hex");
      approvedState = hash === APPROVED.sha256 ? "ok" : "modified";
      continue;
    }

    scanned++;
    if (/\.pdf$/i.test(name)) {
      unapprovedPdfs.push(rel);
      continue;
    }
    const text = bytes.toString("latin1");
    if (pattern.test(text)) findings.push(rel);
    if (resumeOnlyPattern.test(text)) resumeOnlyFindings.push(rel);
    if ((!LOCAL_SECRET_FILE.test(name) || EXAMPLE_FILE.test(name)) && credentialPattern.test(text)) credentialFindings.push(rel);
    if (AI_SOURCE_DIRS.some((d) => rel === d || rel.startsWith(d + sep)) && resumeReference.test(text)) aiSourceFindings.push(rel);
  }
}

walk(root);

console.log(`Scanned ${scanned} files strictly (source, config, docs, assets and build output; node_modules and .git excluded).`);
let failed = false;

if (approvedState === "ok") {
  console.log(`Approved résumé exception: ${APPROVED.path} (SHA-256 matches, unchanged).`);
} else if (approvedState === "modified") {
  console.error(`FAIL: ${APPROVED.path} does not match the approved SHA-256. It was modified or replaced.`);
  failed = true;
} else {
  console.error(`FAIL: approved résumé not found at ${APPROVED.path}.`);
  failed = true;
}

const report = (list, message) => {
  if (!list.length) return;
  console.error(`FAIL: ${message} in ${list.length} file(s):`);
  for (const f of list) console.error(`  - ${f}`);
  failed = true;
};

if (unapprovedPdfs.length) {
  console.error(`FAIL: ${unapprovedPdfs.length} PDF(s) are not approved:`);
  for (const f of unapprovedPdfs) console.error(`  - ${f}`);
  failed = true;
}
report(findings, "prohibited terms found");
report(resumeOnlyFindings, "résumé-only details found");
report(credentialFindings, "credential-shaped strings found");
report(aiSourceFindings, "AI knowledge sources reference the résumé PDF");

if (failed) process.exit(1);
console.log("PASS: no prohibited terms outside the approved résumé; no résumé-only details, credentials or PDF references in AI sources.");
