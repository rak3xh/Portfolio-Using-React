// Synchronous module hooks for running the TypeScript sources under
// `node --test` without a bundler (Node >= 22.15 / 24):
//  - resolves the "@/..." path alias used across the project
//  - resolves extension-less imports to .ts / .tsx / index.ts
//  - stubs static image imports (Next.js turns these into objects)
import { existsSync, statSync } from "node:fs";
import { dirname, resolve as resolvePath } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolvePath(dirname(fileURLToPath(import.meta.url)), "..", "..");
const ASSET = /\.(png|jpe?g|gif|webp|avif|svg|ico)$/i;
const EXTENSIONS = ["", ".ts", ".tsx", ".mjs", ".js", "/index.ts"];

function tryFile(base) {
  for (const ext of EXTENSIONS) {
    const candidate = base + ext;
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

export function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const file = tryFile(resolvePath(root, specifier.slice(2)));
    if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    const file = tryFile(resolvePath(dirname(fileURLToPath(context.parentURL)), specifier));
    if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

export function load(url, context, nextLoad) {
  if (ASSET.test(url)) {
    return {
      format: "module",
      shortCircuit: true,
      source: `export default { src: ${JSON.stringify(url.slice(url.lastIndexOf("/")))}, width: 1200, height: 800, blurDataURL: "" };`,
    };
  }
  return nextLoad(url, context);
}
