import { ABOUT_FACTS, ROLE_POLICY } from "@/content/ai/faq";
import { ALLOWED_LINKS } from "@/content/ai/links";
import { projects } from "@/content/projects";
import { achievements, coreStack, education, experience, site, skills } from "@/content/site";
import { estimateTokens } from "@/lib/ai/budget";

/**
 * The public knowledge base for RAK3XH AI.
 *
 * Built ONLY from explicitly selected public fields of the portfolio's
 * content files. It never reads the résumé PDF, the repository, Git
 * history, environment variables or any private source. It contains no
 * secrets and must be safe to publish verbatim: treat it as public.
 */

export type KnowledgeSection = {
  id: string;
  title: string;
  keywords: readonly string[];
  text: string;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function month(iso: string) {
  const [y, m] = iso.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

const job = experience[0];

/** Always included: identity, role policy and what the assistant can link to. */
export const CORE_SECTION: KnowledgeSection = {
  id: "core",
  title: "Profile",
  keywords: [],
  text: [
    `Name: ${site.name} (online handle: ${site.handle}).`,
    `Role: ${site.role}, based in ${site.location}.`,
    `Summary: ${site.description}`,
    `Core stack: ${coreStack.join(", ")}.`,
    ROLE_POLICY,
    `Public contact: email ${site.email}; GitHub ${site.links.github}; LinkedIn ${site.links.linkedin}.`,
  ].join("\n"),
};

const sections: KnowledgeSection[] = [
  {
    id: "experience",
    title: "Professional experience",
    keywords: ["experience", "work", "job", "role", "career", "company", "employer", "team", "responsib", "promot", "award", "current", "automation", "jenkins", "powershell", "migration", "visual studio", "mfc", "debug", "windbg", "gdb", "wireshark", "socket", "installer", "vm", "pipeline"],
    text: [
      `${job.role}, ${month(job.start)} to ${job.end ? month(job.end) : "present"}, India.`,
      job.summary,
      job.note ?? "",
      ...job.groups.map((g) => `${g.title}: ${g.items.join(" ")}`),
      `Technologies: ${job.stack.join(", ")}.`,
    ]
      .filter(Boolean)
      .join("\n"),
  },
  {
    id: "skills",
    title: "Technical skills",
    keywords: ["skill", "stack", "language", "technolog", "tool", "framework", "library", "know", "c++", "c#", ".net", "database", "sql", "linux", "network", "tcp", "udp", "sip", "javascript", "php", "python", "react"],
    text: skills.map((g) => `${g.group}: ${g.items.join(", ")}.`).join("\n"),
  },
  {
    id: "education",
    title: "Education",
    keywords: ["education", "study", "studied", "degree", "university", "college", "msc", "m.sc", "bsc", "b.sc", "cgpa", "gpa", "qualif", "certif"],
    text: [
      ...education.map((e) => `${e.degree}, ${e.school}, ${e.period}, ${e.score}.`),
      "No professional certifications are listed on the portfolio.",
    ].join("\n"),
  },
  {
    id: "achievements",
    title: "Coding achievements",
    keywords: ["achiev", "leetcode", "geeksforgeeks", "gfg", "contest", "rank", "rating", "problem", "dsa", "algorithm", "competitive", "badge", "streak"],
    text: achievements.map((a) => `${a.value} ${a.label}: ${a.detail}`).join("\n"),
  },
  {
    id: "about",
    title: "About",
    keywords: ["about", "who", "background", "from", "hobby", "hobbies", "interest", "personal", "live", "based", "location", "introduce", "yourself"],
    text: ABOUT_FACTS.join("\n"),
  },
  {
    id: "projects-overview",
    title: "Projects overview",
    keywords: ["project", "portfolio", "built", "build", "work", "github", "repo", "case stud", "showcase"],
    text: projects.map((p) => `${p.title} (${p.badge}, ${p.year}): ${p.summary} Link marker: [[project:${p.slug}]].`).join("\n"),
  },
  ...projects.map<KnowledgeSection>((p) => ({
    id: `project:${p.slug}`,
    title: p.title,
    keywords: [p.slug, p.shortTitle.toLowerCase(), ...p.stack.map((s) => s.toLowerCase()), ...p.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3)],
    text: [
      `${p.title} (${p.kind}, ${p.year}). Stack: ${p.stack.join(", ")}.`,
      p.tagline,
      p.summary,
      `Key implementation points: ${p.implementation.map((i) => i.title).join("; ")}.`,
      `Engineering decisions: ${p.decisions.map((d) => d.title).join("; ")}.`,
      `Case study: [[project:${p.slug}]]. Source code: [[repo:${p.slug}]].`,
    ].join("\n"),
  })),
];

export const KNOWLEDGE_SECTIONS: readonly KnowledgeSection[] = sections;

/** Page and profile link markers listed in the system prompt (project markers live in their sections). */
export const LINK_MARKER_LIST = ALLOWED_LINKS.filter((l) => !/^(project|repo):/.test(l.id))
  .map((l) => `[[${l.id}]] = ${l.label}`)
  .join("\n");

/** Upper bound on knowledge tokens per request (core included). */
export const KNOWLEDGE_TOKEN_BUDGET = 1_300;

/**
 * Deterministic keyword router: no vector database, no model call. Picks
 * the best-matching sections within the token budget; falls back to the
 * projects overview and experience when nothing matches.
 */
export function selectKnowledge(question: string, budget = KNOWLEDGE_TOKEN_BUDGET): KnowledgeSection[] {
  const q = question.toLowerCase();
  const scored = KNOWLEDGE_SECTIONS.map((s, order) => ({
    s,
    order,
    score: s.keywords.reduce((n, k) => n + (k && q.includes(k) ? (k.length > 6 ? 2 : 1) : 0), 0),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((x) => x.s);

  const fallback = KNOWLEDGE_SECTIONS.filter((s) => s.id === "projects-overview" || s.id === "experience");
  const candidates = scored.length ? scored : fallback;

  const chosen: KnowledgeSection[] = [CORE_SECTION];
  let used = estimateTokens(CORE_SECTION.text);
  for (const s of candidates) {
    const cost = estimateTokens(s.text);
    if (used + cost > budget) continue;
    chosen.push(s);
    used += cost;
  }
  return chosen;
}

export function renderKnowledge(selected: readonly KnowledgeSection[]): string {
  return selected.map((s) => `## ${s.title}\n${s.text}`).join("\n\n");
}
