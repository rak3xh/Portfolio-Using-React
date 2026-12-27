import { achievements, education, experience, site, skills } from "@/content/site";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatMonth(iso: string) {
  const [y, m] = iso.split("-");
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** Long groups span the full width; a trailing half-width group is widened so rows never end with a gap. */
function groupSpans(groups: { items: string[] }[]) {
  let halves = 0;
  return groups.map((g, i) => {
    const full = g.items.length > 2 || (i === groups.length - 1 && halves % 2 === 0);
    if (!full) halves++;
    return full;
  });
}

export function ExperienceList() {
  return (
    <div className="space-y-6">
      {experience.map((job) => (
        <article key={job.start} className="grid gap-6 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-4" data-reveal>
            <div className="card p-6 lg:sticky lg:top-24">
              <span className="chip border-transparent bg-accent-fill font-medium text-on-accent">Current role</span>
              <h3 className="display mt-5 text-[2.4rem]">{job.role}</h3>
              <p className="mt-3 font-mono text-[0.84rem] text-fg-2">
                <time dateTime={job.start}>{formatMonth(job.start)}</time> —{" "}
                {job.end ? <time dateTime={job.end}>{formatMonth(job.end)}</time> : "Present"}
                <span className="text-muted"> · India</span>
              </p>
              <p className="mt-5 leading-relaxed text-fg-2">{job.summary}</p>
              {job.note ? (
                <p className="mt-4 border-l-2 border-accent-fill pl-3 text-[0.94rem] leading-relaxed text-fg-2">{job.note}</p>
              ) : null}
              <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Technologies">
                {job.stack.map((s) => (
                  <li key={s} className="chip">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {job.groups.map((g, gi, all) => (
              <section
                key={g.title}
                aria-labelledby={`xp-${gi}`}
                className={`card p-6 ${groupSpans(all)[gi] ? "sm:col-span-2" : ""}`}
                data-reveal
                style={{ ["--d" as string]: (gi % 2) * 80 }}
              >
                <p className="label text-accent">{`// 0${gi + 1}`}</p>
                <h4 id={`xp-${gi}`} className="mt-2 font-display text-xl font-semibold tracking-[-0.02em]">
                  {g.title}
                </h4>
                <ul className={`mt-4 grid gap-3 ${groupSpans(all)[gi] && g.items.length > 1 ? (g.items.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2") : ""}`}>
                  {g.items.map((item) => (
                    <li key={item} className="flex gap-3 text-[0.96rem] leading-relaxed text-fg-2">
                      <span aria-hidden="true" className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent-fill" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

export function EducationList() {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {education.map((e, i) => (
        <li key={e.degree} className="card flex flex-col p-6" data-reveal style={{ ["--d" as string]: i * 80 }}>
          <div className="label flex justify-between">
            <span>{e.period}</span>
            <span className="text-accent">{e.score}</span>
          </div>
          <p className="mt-4 font-display text-2xl font-semibold tracking-[-0.02em]">{e.degree}</p>
          <p className="mt-1 text-fg-2">{e.school}</p>
        </li>
      ))}
    </ul>
  );
}

export function SkillsGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {skills.map((g, i) => (
        <section
          key={g.group}
          aria-labelledby={`skills-${g.code}`}
          className="card spotlight p-6"
          data-reveal
          style={{ ["--d" as string]: (i % 3) * 80 }}
        >
          <div className="label flex items-center justify-between">
            <span className="text-accent">{g.code}/</span>
            <span>{String(g.items.length).padStart(2, "0")}</span>
          </div>
          <h3 id={`skills-${g.code}`} className="mt-3 font-display text-xl font-semibold tracking-[-0.02em]">
            {g.group}
          </h3>
          <ul className="mt-5 flex flex-wrap gap-1.5">
            {g.items.map((s) => (
              <li key={s} className="chip">
                {s}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function AchievementsGrid() {
  return (
    <div>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {achievements.map((a, i) => (
          <div key={a.label} className="card flex flex-col p-6" data-reveal style={{ ["--d" as string]: i * 70 }}>
            <dt className="order-2 mt-4">
              <span className="font-mono text-[0.8rem] text-accent">{a.label}</span>
              <span className="mt-2 block text-[0.94rem] leading-relaxed text-fg-2">{a.detail}</span>
            </dt>
            <dd className="display order-1 text-[clamp(2.8rem,4.6vw,3.8rem)] leading-none">{a.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.92rem] text-fg-2">
        <span className="label">{"// profiles"}</span>
        <a className="link" href={site.links.leetcode}>
          LeetCode · rak3xh
        </a>
        <a className="link" href={site.links.geeksforgeeks}>
          GeeksforGeeks · rak3xh
        </a>
        <a className="link" href="https://github.com/rak3xh/DSA-Practice-in-CPP">
          Practice log on GitHub
        </a>
      </p>
    </div>
  );
}
