import type { Metadata } from "next";
import Link from "next/link";
import { DownloadIcon } from "@/components/icons";
import { AchievementsGrid, EducationList, ExperienceList, SkillsGrid } from "@/components/profile-sections";
import { SectionHeading } from "@/components/section-heading";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Experience",
  description:
    "Professional experience, education, skills and coding achievements of Rakesh Mondal, Software Engineer working in C++, C# and .NET.",
  path: "/experience",
});

export default function ExperiencePage() {
  return (
    <div className="page-enter">
      <header className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
        <div className="shell pt-12 pb-14 md:pt-16">
          <p className="label">{"// experience · education · skills"}</p>
          <h1 className="display mt-6 text-[clamp(3.2rem,9vw,7.5rem)] leading-[0.9]">
            <span className="word">
              <span style={{ ["--d" as string]: 60 }}>Experience</span>
            </span>
          </h1>
          <p className="fade-up mt-6 max-w-2xl text-xl leading-snug text-fg-2" style={{ ["--d" as string]: 240 }}>
            Building, debugging and modernising large Windows applications in C++, C# and .NET, backed by a computer
            science education and a daily problem-solving habit.
          </p>
          <div className="fade-up mt-8 flex flex-wrap gap-3" style={{ ["--d" as string]: 340 }}>
            <Link href="/resume" className="btn btn-primary">
              <DownloadIcon className="arrow arrow-down" /> Résumé
            </Link>
            <Link href="/#contact" className="btn btn-ghost">
              Get in touch
            </Link>
          </div>
        </div>
      </header>

      <section aria-labelledby="role-title" className="shell py-12">
        <SectionHeading code="01" label="professional" id="role-title" title="Role" />
        <div className="mt-10">
          <ExperienceList />
        </div>
      </section>

      <section aria-labelledby="edu-title" className="shell py-12">
        <SectionHeading code="02" label="academic" id="edu-title" title="Education" />
        <div className="mt-10">
          <EducationList />
        </div>
      </section>

      <section aria-labelledby="skills-title" className="shell py-12">
        <SectionHeading code="03" label="toolkit" id="skills-title" title="Skills" />
        <div className="mt-10">
          <SkillsGrid />
        </div>
      </section>

      <section aria-labelledby="ach-title" className="shell py-12">
        <SectionHeading code="04" label="practice" id="ach-title" title="Achievements" />
        <div className="mt-10">
          <AchievementsGrid />
        </div>
      </section>
    </div>
  );
}
