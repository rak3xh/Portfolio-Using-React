import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { CodeFigure } from "@/components/code-figure";
import { ArrowRight, ArrowUpRight, GitHubIcon } from "@/components/icons";
import { ProjectCover } from "@/components/project-cover";
import { getProject, projects } from "@/content/projects";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return pageMetadata({
    title: project.metaTitle ?? project.title,
    description: project.summary,
    path: `/work/${project.slug}`,
    type: "article",
    image: `/work/${project.slug}/opengraph-image`,
  });
}

const sections = [
  ["overview", "Overview"],
  ["problem", "Problem"],
  ["implementation", "Implementation"],
  ["stack", "Technology stack"],
  ["decisions", "Engineering decisions"],
  ["challenges", "Challenges & solutions"],
  ["evidence", "Screenshots & source"],
  ["retrospective", "What I'd change"],
] as const;

function Block({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24 pb-16">
      <div className="flex items-center gap-3" data-reveal>
        <span className="label text-accent">{`// 0${n}`}</span>
        <span aria-hidden="true" className="rule-draw h-px flex-1 bg-line" />
      </div>
      <h2 id={`${id}-title`} className="mt-4 font-display text-[clamp(1.8rem,3vw,2.5rem)] font-semibold tracking-[-0.03em]">
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default async function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const i = projects.indexOf(project);
  const next = projects[(i + 1) % projects.length];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareSourceCode",
      name: project.title,
      description: project.summary,
      codeRepository: project.repo,
      programmingLanguage: project.stack.slice(0, 3),
      dateCreated: project.year.slice(0, 4),
      url: `${site.url}/work/${project.slug}`,
      author: { "@type": "Person", name: site.name, url: site.url },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: site.url },
        { "@type": "ListItem", position: 2, name: "Work", item: `${site.url}/#work` },
        { "@type": "ListItem", position: 3, name: project.title, item: `${site.url}/work/${project.slug}` },
      ],
    },
  ];

  return (
    <article className="page-enter">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div aria-hidden="true" className="read-progress fixed top-16 left-0 z-40 h-0.5 w-full bg-accent-fill" />

      {/* Header */}
      <header className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
        <div className="shell pt-10 pb-12 md:pt-14">
          <nav aria-label="Breadcrumb" className="label flex flex-wrap items-center gap-2">
            <Link href="/#work" className="link">
              work
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-fg-2">
              {project.slug}
            </span>
          </nav>

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="chip border-transparent bg-accent-fill font-medium text-on-accent">{project.badge}</span>
            <span className="chip">{project.kind}</span>
            <span className="chip">{project.year}</span>
          </div>

          <h1 className="display mt-6 max-w-[16ch] text-[clamp(2.8rem,7.5vw,6.5rem)] leading-[0.92]">
            {project.title.split(" ").map((w, k) => (
              <Fragment key={k}>
                <span className="word">
                  <span style={{ ["--d" as string]: 60 + k * 60 }}>{w}</span>
                </span>{" "}
              </Fragment>
            ))}
          </h1>
          <p className="fade-up mt-6 max-w-2xl text-[clamp(1.1rem,1.8vw,1.35rem)] leading-snug text-fg-2" style={{ ["--d" as string]: 320 }}>
            {project.tagline}
          </p>

          <div className="fade-up mt-8 flex flex-wrap gap-3" style={{ ["--d" as string]: 420 }}>
            {project.demo ? (
              <a href={project.demo} className="btn btn-primary">
                Open live demo <ArrowUpRight size={15} />
              </a>
            ) : null}
            <a href={project.repo} className={project.demo ? "btn" : "btn btn-primary"}>
              <GitHubIcon size={16} /> View source on GitHub
            </a>
            <Link href="/#work" className="btn btn-ghost">
              All projects
            </Link>
          </div>
        </div>
      </header>

      {/* Cover + facts */}
      <div className="shell">
        <div className="fade-up card overflow-hidden" style={{ ["--d" as string]: 480 }}>
          <ProjectCover
            project={project}
            preload
            sizes="(max-width: 1340px) 92vw, 1240px"
            className={
              project.cover.frame === "window"
                ? "w-full"
                : project.cover.kind === "image"
                  ? "aspect-[16/9] max-h-[70vh] w-full"
                  : "aspect-[16/8] w-full"
            }
          />
          <dl className="grid grid-cols-3 border-t border-line">
            {project.facts.map((f, k) => (
              <div key={f.label} className={`p-5 sm:p-6 ${k > 0 ? "border-l border-line" : ""}`}>
                <dt className="label">{f.label}</dt>
                <dd className="mt-1.5 font-display text-[clamp(1.15rem,2.6vw,2rem)] leading-tight font-semibold tracking-[-0.02em]">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Body */}
      <div className="shell mt-20 grid gap-10 lg:grid-cols-12 lg:gap-10">
        <nav aria-label="Case study sections" className="hidden lg:col-span-3 lg:block">
          <ol className="sticky top-28 space-y-0.5 border-l border-line">
            {sections.map(([id, label], n) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="-ml-px flex gap-3 border-l border-transparent py-1.5 pl-4 text-[0.88rem] text-muted transition-colors hover:border-accent-fill hover:text-fg"
                >
                  <span className="font-mono text-[0.75rem] text-accent">0{n + 1}</span>
                  {label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0 lg:col-span-9 xl:col-span-8">
          <Block id="overview" n={1} title="Overview">
            <div className="prose-body max-w-2xl">
              {project.overview.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </Block>

          <Block id="problem" n={2} title="Problem">
            <div className="prose-body max-w-2xl">
              {project.problem.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </Block>

          <Block id="implementation" n={3} title="Technical implementation">
            <ol className="space-y-3">
              {project.implementation.map((step, k) => (
                <li key={step.title} className="card grid gap-2 p-5 sm:grid-cols-[2.75rem_1fr] sm:p-6" data-reveal>
                  <span className="font-mono text-[0.8rem] text-accent">{String(k + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-[1.05rem] font-semibold">{step.title}</h3>
                    <p className="mt-1.5 leading-relaxed text-fg-2">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Block>

          <Block id="stack" n={4} title="Technology stack">
            {project.stackGroups ? (
              <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {project.stackGroups.map((g) => (
                  <div key={g.label} data-reveal>
                    <h3 className="label">{g.label}</h3>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {g.items.map((s) => (
                        <li key={s} className="chip h-8 px-3 text-[0.8rem]">
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {project.stack.map((s) => (
                  <li key={s} className="chip h-8 px-3 text-[0.8rem]">
                    {s}
                  </li>
                ))}
              </ul>
            )}
          </Block>

          <Block id="decisions" n={5} title="Engineering decisions">
            <div className="grid gap-3 sm:grid-cols-2">
              {project.decisions.map((dd) => (
                <div key={dd.title} className="card p-6" data-reveal>
                  <h3 className="font-display text-lg font-semibold tracking-[-0.015em]">{dd.title}</h3>
                  <p className="mt-2 text-[0.98rem] leading-relaxed text-fg-2">{dd.body}</p>
                </div>
              ))}
            </div>
          </Block>

          <Block id="challenges" n={6} title="Challenges & solutions">
            <ul className="space-y-3">
              {project.challenges.map((c) => (
                <li key={c.challenge} className="card grid overflow-hidden md:grid-cols-2" data-reveal>
                  <div className="p-6">
                    <p className="label">challenge</p>
                    <p className="mt-2 leading-snug font-medium">{c.challenge}</p>
                  </div>
                  <div className="border-t border-line bg-surface-2 p-6 md:border-t-0 md:border-l">
                    <p className="label text-accent">solution</p>
                    <p className="mt-2 leading-relaxed text-fg-2">{c.solution}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Block>

          <Block id="evidence" n={7} title="Screenshots & source">
            <div className="grid gap-5 sm:grid-cols-2">
              {project.figures.map((f, k) =>
                f.kind === "image" ? (
                  <figure key={k} className={f.size === "half" ? "" : "sm:col-span-2"} data-reveal>
                    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
                      <Image
                        src={f.src}
                        alt={f.alt}
                        placeholder="blur"
                        sizes={f.size === "half" ? "(max-width: 640px) 92vw, 30vw" : "(max-width: 1024px) 92vw, 60vw"}
                        className="h-auto w-full"
                      />
                    </div>
                    <figcaption className="mt-2.5 text-sm text-muted">{f.caption}</figcaption>
                  </figure>
                ) : (
                  <div key={k} className="min-w-0 sm:col-span-2">
                    <CodeFigure figure={f} />
                  </div>
                ),
              )}
            </div>
            {project.sourceLinks ? (
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3" aria-label="Live demo and source code">
                {project.sourceLinks.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="link inline-flex items-center gap-1 text-[0.95rem]">
                      {l.label} <ArrowUpRight size={13} />
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </Block>

          <Block id="retrospective" n={8} title="What I'd change today">
            <ul className="space-y-2.5">
              {project.retrospective.map((r) => (
                <li key={r} className="flex gap-3 rounded-xl border border-dashed border-line-strong p-4 leading-relaxed text-fg-2">
                  <span aria-hidden="true" className="font-mono text-accent">
                    →
                  </span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </Block>
        </div>
      </div>

      {/* Next project */}
      <nav aria-label="Next case study" className="shell mt-8">
        <Link
          href={`/work/${next.slug}`}
          className="card spotlight group flex items-center justify-between gap-6 p-7 transition-[border-color,transform] duration-500 ease-out-expo hover:-translate-y-0.5 hover:border-line-strong sm:p-10"
        >
          <span>
            <span className="label">{`// next · ${next.badge}`}</span>
            <span className="display mt-3 block text-[clamp(1.9rem,4.5vw,3.6rem)]">{next.title}</span>
          </span>
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent-fill text-on-accent transition-transform duration-500 ease-out-expo group-hover:translate-x-1">
            <ArrowRight size={18} />
          </span>
        </Link>
      </nav>
    </article>
  );
}
