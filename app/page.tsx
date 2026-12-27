import Image from "next/image";
import Link from "next/link";
import portrait from "@/assets/profile-portrait.jpg";
import { ContactForm } from "@/components/contact-form";
import { CopyEmail } from "@/components/copy-email";
import { ArrowRight, DownloadIcon, GitHubIcon, LinkedInIcon } from "@/components/icons";
import { AchievementsGrid, EducationList, ExperienceList, SkillsGrid } from "@/components/profile-sections";
import { ProjectShowcase } from "@/components/project-showcase";
import { SectionHeading } from "@/components/section-heading";
import { projects } from "@/content/projects";
import { coreStack, impact, site } from "@/content/site";

const strengths = [
  {
    key: "win32/",
    title: "Windows applications",
    body: "C++, C# and VB.NET desktop software, from new features to full toolset and framework migrations.",
  },
  {
    key: "ci/",
    title: "Build & release automation",
    body: "PowerShell, Bash and Jenkins pipelines that package, deploy and regression-test Windows software.",
  },
  {
    key: "net/",
    title: "Networking & debugging",
    body: "Root-cause analysis with GDB, WinDbg and Wireshark across TCP/IP, UDP and SIP traffic.",
  },
];

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  url: site.url,
  description: site.description,
  inLanguage: "en",
  author: { "@type": "Person", name: site.name },
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  url: site.url,
  email: `mailto:${site.email}`,
  image: `${site.url}${portrait.src}`,
  address: { "@type": "PostalAddress", addressLocality: "Bengaluru", addressCountry: "IN" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Vidyasagar University" },
  knowsAbout: ["C++", "C#", ".NET", "MFC", "Windows application development", "Build automation", "Computer networks", "Algorithms"],
  sameAs: [site.links.github, site.links.linkedin, site.links.leetcode, site.links.geeksforgeeks],
};

const d = (ms: number) => ({ ["--d" as string]: ms });

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([websiteJsonLd, personJsonLd]).replace(/</g, "\\u003c"),
        }}
      />

      {/* ------------------------------------------------------------ Hero */}
      <section aria-labelledby="hero-title" className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
        <div
          aria-hidden="true"
          className="absolute -top-40 right-[-10%] -z-10 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,var(--glow),transparent_65%)] blur-2xl"
        />

        <div className="shell grid gap-12 pt-12 pb-16 md:pt-16 lg:grid-cols-12 lg:gap-10 lg:pt-20 lg:pb-24">
          <div className="flex flex-col lg:col-span-7 lg:pt-6">
            <p className="fade-up chip w-fit bg-surface" style={d(0)}>
              <span aria-hidden="true" className="pulse-dot h-2 w-2 rounded-full bg-accent-fill" />
              {site.role} · {site.location}
            </p>

            <h1 id="hero-title" className="display mt-7 text-[clamp(3.6rem,9vw,7.75rem)] leading-[0.9]">
              <span className="word">
                <span style={d(120)}>Rakesh</span>
              </span>{" "}
              <span className="word">
                <span style={d(210)}>
                  Mondal<span className="text-accent">.</span>
                </span>
              </span>
            </h1>

            <p
              className="fade-up mt-6 font-display text-[clamp(1.45rem,2.5vw,2.1rem)] leading-[1.15] font-semibold tracking-[-0.025em] text-fg-2"
              style={d(380)}
            >
              Software Engineer working in <span className="text-fg">C++</span>, <span className="text-fg">C#</span>{" "}
              and <span className="text-fg">.NET</span>.
            </p>

            <p className="fade-up mt-5 max-w-xl text-[1.08rem] leading-relaxed text-fg-2" style={d(470)}>
              {site.intro}
            </p>

            <div className="fade-up mt-8 flex flex-wrap gap-3" style={d(560)}>
              <Link href="#work" className="btn btn-primary">
                View selected work <ArrowRight className="arrow" />
              </Link>
              <a href={site.links.github} className="btn">
                <GitHubIcon size={17} /> GitHub
              </a>
              <Link href="/resume" className="btn btn-ghost">
                <DownloadIcon className="arrow arrow-down" /> Résumé
              </Link>
            </div>

            <div className="fade-up mt-10 lg:mt-auto lg:pt-12" style={d(660)}>
              <p className="label">{"// core stack"}</p>
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Core technologies">
                {coreStack.map((t) => (
                  <li key={t} className="chip bg-surface">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <figure className="relative mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
            <div className="portrait-in overflow-hidden rounded-[1.25rem] border border-line bg-surface-2 shadow-float">
              <Image
                src={portrait}
                alt="Portrait of Rakesh Mondal in a grey blazer and light blue shirt, smiling."
                preload
                fetchPriority="high"
                placeholder="blur"
                sizes="(max-width: 1024px) 92vw, 36vw"
                className="aspect-[4/5] h-auto w-full object-cover"
              />
            </div>
            <figcaption
              className="fade-up card relative mx-4 -mt-16 p-4 font-mono text-[0.78rem] shadow-float sm:mx-8 lg:absolute lg:bottom-8 lg:-left-10 lg:mx-0 lg:mt-0 lg:w-[19rem]"
              style={d(820)}
            >
              <span className="sr-only">Profile summary: </span>
              <dl className="grid grid-cols-[4.5rem_1fr] gap-y-2">
                <dt className="text-muted">role</dt>
                <dd>{site.role}</dd>
                <dt className="text-muted">core</dt>
                <dd>C++ · C# · .NET · MFC</dd>
                <dt className="text-muted">focus</dt>
                <dd>Windows apps · automation</dd>
                <dt className="text-muted">since</dt>
                <dd>
                  2024 <span className="text-accent">●</span> <span className="text-fg-2">active</span>
                </dd>
              </dl>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ------------------------------------------------------- Strengths */}
      <section aria-labelledby="strengths-title" className="border-y border-line bg-bg-2">
        <div className="shell py-14 md:py-16">
          <h2 id="strengths-title" className="sr-only">
            What I work on
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {strengths.map((s, i) => (
              <div key={s.key} className="card spotlight p-6" data-reveal style={d(i * 90)}>
                <p className="label text-accent">{s.key}</p>
                <h3 className="mt-3 font-display text-xl font-semibold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-fg-2">{s.body}</p>
              </div>
            ))}
          </div>
          <dl
            className="mt-4 grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface lg:grid-cols-4"
            data-reveal
          >
            {impact.map((m, i) => (
              <div
                key={m.label}
                className={`flex flex-col p-6 ${i % 2 === 1 ? "border-l border-line" : ""} ${
                  i >= 2 ? "border-t border-line lg:border-t-0" : ""
                } ${i === 2 ? "lg:border-l" : ""}`}
              >
                <dt className="order-2 mt-2 text-[0.92rem] text-fg-2">{m.label}</dt>
                <dd className="display order-1 text-[clamp(2.2rem,4vw,3.2rem)] leading-none">{m.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------------------------------------------------- Selected work */}
      <section id="work" aria-labelledby="work-title" className="shell py-20 md:py-28">
        <SectionHeading
          code="01"
          label="selected work"
          id="work-title"
          title="Projects, explained from the source."
          aside="Four projects chosen for engineering depth. Each case study describes what the code actually does, what I would change today, and links to the repository."
        />
        <div className="mt-12">
          <ProjectShowcase projects={projects} />
        </div>
      </section>

      {/* ------------------------------------------------------ Experience */}
      <section id="experience" aria-labelledby="experience-title" className="border-y border-line bg-bg-2">
        <div className="shell py-20 md:py-28">
          <SectionHeading
            code="02"
            label="experience"
            id="experience-title"
            title="Building and modernising Windows software."
            aside="Professional work on large Windows applications and the automation around them."
          />
          <div className="mt-12">
            <ExperienceList />
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-12 lg:gap-10">
            <p className="label lg:col-span-4 lg:pt-2">{"// education"}</p>
            <div className="lg:col-span-8">
              <EducationList />
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Skills */}
      <section id="skills" aria-labelledby="skills-title" className="shell py-20 md:py-28">
        <SectionHeading
          code="03"
          label="technical skills"
          id="skills-title"
          title="Tools I use every day."
          aside="Grouped by what they are for, with C++, C# and .NET at the centre."
        />
        <div className="mt-12">
          <SkillsGrid />
        </div>
      </section>

      {/* ---------------------------------------------------- Achievements */}
      <section id="achievements" aria-labelledby="achievements-title" className="border-y border-line bg-bg-2">
        <div className="shell py-20 md:py-28">
          <SectionHeading
            code="04"
            label="problem solving"
            id="achievements-title"
            title="A problem a day, in C++."
            aside="A daily practice habit kept for more than two years, with every solution public."
          />
          <div className="mt-12">
            <AchievementsGrid />
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- About */}
      <section id="about" aria-labelledby="about-title" className="shell py-20 md:py-28">
        <SectionHeading code="05" label="about" id="about-title" title="A little more about me." />
        <div className="mt-12 grid gap-10 lg:grid-cols-12">
          <div className="space-y-5 text-[1.1rem] leading-[1.75] text-fg-2 lg:col-span-7" data-reveal>
            <p>
              I&apos;m from New Delhi and studied computer science in West Bengal, first a B.Sc. and then an M.Sc. at
              Vidyasagar University, before moving to Bengaluru to work as a software engineer.
            </p>
            <p>
              Most of what I build runs on Windows: C++ and C# applications, the MFC and .NET layers underneath them,
              and the scripts and pipelines that build and ship them. I like knowing what sits beneath the framework,
              which is why there are raw Win32 programs on my GitHub next to .NET services and a full-stack web
              application.
            </p>
            <p>Away from the keyboard you&apos;ll find me playing games, on a volleyball court or travelling.</p>
          </div>
          <dl className="grid content-start gap-3 lg:col-span-4 lg:col-start-9" data-reveal style={d(100)}>
            {[
              ["based in", site.location],
              ["studied", "M.Sc. Computer Science · CGPA 9.21"],
              ["practising", "1000+ problems solved in C++"],
              ["off the clock", "Games · volleyball · travel"],
            ].map(([k, v]) => (
              <div key={k} className="card px-5 py-4">
                <dt className="label">{k}</dt>
                <dd className="mt-1">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* --------------------------------------------------------- Contact */}
      <section id="contact" aria-labelledby="contact-title" className="shell">
        <div
          className="relative isolate overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#0c0f14] px-6 py-14 text-[#eceff3] sm:px-12 md:py-20"
          data-reveal
        >
          <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10 opacity-60 [--grid:rgb(255_255_255/0.06)]" />
          <div
            aria-hidden="true"
            className="absolute -right-20 -bottom-40 -z-10 h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgb(196_240_74/0.22),transparent_65%)] blur-2xl"
          />
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="font-mono text-[0.78rem] text-[#c4f04a]">{"// 06 · contact"}</p>
              <h2 id="contact-title" className="display mt-5 text-[clamp(2.4rem,5vw,4.2rem)]">
                Let&apos;s build something reliable.
              </h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-white/70">
                For roles, collaborations or a conversation about C++, .NET or Windows engineering, send a message and
                I&apos;ll reply by email.
              </p>
              <div className="mt-8 border-t border-white/10 pt-6">
                <p className="font-mono text-[0.75rem] text-white/50">{"// or reach me directly"}</p>
                <a
                  href={`mailto:${site.email}`}
                  className="mt-2 inline-block font-display text-[clamp(1.15rem,2vw,1.45rem)] font-semibold tracking-[-0.02em] break-all text-white underline decoration-white/25 underline-offset-[0.2em] transition-colors hover:decoration-[#c4f04a]"
                >
                  {site.email}
                </a>
                <div className="contact-actions mt-5 flex flex-wrap gap-2.5">
                  <CopyEmail email={site.email} />
                  <a href={site.links.linkedin} rel="me" className="btn">
                    <LinkedInIcon size={16} /> LinkedIn
                  </a>
                  <a href={site.links.github} rel="me" className="btn">
                    <GitHubIcon size={16} /> GitHub
                  </a>
                </div>
              </div>
            </div>
            <div className="contact-actions lg:col-span-7">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
                <ContactForm email={site.email} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
