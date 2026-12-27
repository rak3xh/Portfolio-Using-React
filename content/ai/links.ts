import { projects } from "@/content/projects";
import { site } from "@/content/site";

/**
 * The ONLY links RAK3XH AI may show. The model writes markers such as
 * [[project:discord-bot]]; the server resolves known IDs to these entries
 * and drops anything else. The model can never produce an arbitrary URL.
 */

export type AllowedLink = { id: string; label: string; href: string };

const pages: AllowedLink[] = [
  { id: "page:home", label: "Portfolio home", href: "/" },
  { id: "page:work", label: "Selected work", href: "/#work" },
  { id: "page:experience", label: "Experience", href: "/experience" },
  { id: "page:skills", label: "Technical skills", href: "/#skills" },
  { id: "page:achievements", label: "Coding achievements", href: "/#achievements" },
  { id: "page:about", label: "About", href: "/#about" },
  { id: "page:contact", label: "Contact", href: "/#contact" },
  { id: "page:resume", label: "Résumé", href: "/resume" },
];

const profiles: AllowedLink[] = [
  { id: "profile:github", label: "GitHub", href: site.links.github },
  { id: "profile:linkedin", label: "LinkedIn", href: site.links.linkedin },
  { id: "profile:leetcode", label: "LeetCode", href: site.links.leetcode },
  { id: "profile:geeksforgeeks", label: "GeeksforGeeks", href: site.links.geeksforgeeks },
  { id: "contact:email", label: site.email, href: `mailto:${site.email}` },
];

const projectLinks: AllowedLink[] = projects.flatMap((p) => [
  { id: `project:${p.slug}`, label: p.shortTitle, href: `/work/${p.slug}` },
  { id: `repo:${p.slug}`, label: `${p.shortTitle} on GitHub`, href: p.repo },
]);

export const ALLOWED_LINKS: readonly AllowedLink[] = [...pages, ...profiles, ...projectLinks];

export const LINKS_BY_ID: ReadonlyMap<string, AllowedLink> = new Map(ALLOWED_LINKS.map((l) => [l.id, l]));

/** Absolute URLs the assistant may mention verbatim (the public profiles and repositories). */
export const ALLOWED_ABSOLUTE_URLS: ReadonlySet<string> = new Set(
  ALLOWED_LINKS.filter((l) => /^https:\/\//.test(l.href)).map((l) => l.href.replace(/\/$/, "")),
);
