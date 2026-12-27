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
 * Exit code 0 = pass, 1 = fail.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = process.cwd();
const encoded = ["dGVjaFxzKm1haGluZHJh", "a2V5c2lnaHQ="]; // regex sources
const pattern = new RegExp(encoded.map((e) => Buffer.from(e, "base64").toString("utf8")).join("|"), "i");

const APPROVED = {
  path: ["public", "documents", "Rakesh_Mondal_Resume.pdf"].join(sep),
  sha256: "5f616934febafc6948cf7ff451b7d8f44245e105201197974455bddd961bddc3",
};
const SKIP_DIRS = new Set(["node_modules", ".git", ".vercel"]);

const findings = [];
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
    if (pattern.test(bytes.toString("latin1"))) findings.push(rel);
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

if (unapprovedPdfs.length) {
  console.error(`FAIL: ${unapprovedPdfs.length} PDF(s) are not approved:`);
  for (const f of unapprovedPdfs) console.error(`  - ${f}`);
  failed = true;
}

if (findings.length) {
  console.error(`FAIL: prohibited terms found in ${findings.length} file(s):`);
  for (const f of findings) console.error(`  - ${f}`);
  failed = true;
}

if (failed) process.exit(1);
console.log("PASS: no prohibited terms outside the approved résumé.");
