import Link from "next/link";
import { ProjectCover } from "@/components/project-cover";
import { ArrowRight, ArrowUpRight, GitHubIcon } from "@/components/icons";
import { moreWork, type Project } from "@/content/projects";

/** Bento layout: wide/narrow pairs that alternate, so no two rows look alike. */
const layout = [
  { span: "lg:col-span-7", aspect: "aspect-[16/10]" },
  { span: "lg:col-span-5", aspect: "aspect-[16/10] lg:aspect-[5/4]" },
  { span: "lg:col-span-5", aspect: "aspect-[16/10] lg:aspect-[5/4]" },
  { span: "lg:col-span-7", aspect: "aspect-[16/10]" },
];

function ProjectCard({ project, i }: { project: Project; i: number }) {
  const l = layout[i % layout.length];
  return (
    <article
      className={`card spotlight group flex flex-col overflow-hidden transition-[transform,border-color,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:border-line-strong hover:shadow-float ${l.span}`}
      data-reveal
      style={{ ["--d" as string]: (i % 2) * 90 }}
    >
      <div className="relative overflow-hidden border-b border-line">
        <ProjectCover
          project={project}
          sizes="(max-width: 1024px) 92vw, 46vw"
          className={`${l.aspect} w-full transition-transform duration-700 ease-out-expo group-hover:scale-[1.02]`}
        />
        <span className="chip absolute top-4 left-4 border-line-strong bg-surface/90 font-medium text-fg backdrop-blur">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent-fill" />
          {project.badge}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="label flex items-center justify-between">
          <span>
            {project.index} · {project.kind}
          </span>
          <span>{project.year}</span>
        </div>
        <h3 className="mt-3 font-display text-[clamp(1.6rem,2.4vw,2.1rem)] leading-[1.05] font-semibold tracking-[-0.025em]">
          <Link href={`/work/${project.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:outline-2 focus-visible:after:outline-accent">
            {project.title}
          </Link>
        </h3>
        <p className="mt-3 max-w-xl leading-relaxed text-fg-2">{project.summary}</p>
        <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Technologies">
          {project.stack.slice(0, 5).map((s) => (
            <li key={s} className="chip">
              {s}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-center justify-between gap-4 pt-7">
          <span className="inline-flex items-center gap-2 text-[0.92rem] font-medium">
            Read case study
            <ArrowRight className="transition-transform duration-500 ease-out-expo group-hover:translate-x-1" />
          </span>
          <a
            href={project.repo}
            className="relative z-10 inline-flex h-9 items-center gap-2 rounded-lg border border-line px-3 text-[0.84rem] text-fg-2 transition-colors hover:border-fg hover:text-fg"
            aria-label={`${project.shortTitle} source code on GitHub`}
          >
            <GitHubIcon size={15} />
            Source
          </a>
        </div>
      </div>
    </article>
  );
}

export function ProjectShowcase({ projects }: { projects: Project[] }) {
  return (
    <div>
      <div className="grid gap-5 lg:grid-cols-12">
        {projects.map((p, i) => (
          <ProjectCard key={p.slug} project={p} i={i} />
        ))}
      </div>

      <div className="mt-8 grid gap-5 rounded-2xl border border-dashed border-line-strong p-6 md:grid-cols-12" data-reveal>
        <div className="md:col-span-3">
          <p className="label">{"// more on github"}</p>
          <p className="mt-2 text-[0.95rem] text-fg-2">Smaller original projects, without case studies.</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3 md:col-span-9">
          {moreWork.map((w) => (
            <li key={w.href}>
              <a
                href={w.href}
                className="group flex h-full flex-col rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong"
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="font-medium">{w.title}</span>
                  <ArrowUpRight className="mt-1 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg" />
                </span>
                <span className="mt-1.5 text-[0.9rem] leading-relaxed text-fg-2">{w.description}</span>
                <span className="label mt-3">{w.stack}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
