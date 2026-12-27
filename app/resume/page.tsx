import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, DownloadIcon } from "@/components/icons";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Résumé",
  description: "Download the résumé of Rakesh Mondal, Software Engineer working in C++, C# and .NET, as a PDF.",
  path: "/resume",
});

export default function ResumePage() {
  return (
    <div className="page-enter relative isolate overflow-hidden">
      <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
      <div className="shell grid gap-12 pt-12 pb-6 md:pt-16 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="label">{"// document · pdf"}</p>
          <h1 className="display mt-6 text-[clamp(3.2rem,9vw,7.5rem)] leading-[0.9]">
            <span className="word">
              <span style={{ ["--d" as string]: 60 }}>Résumé</span>
            </span>
          </h1>
          <p className="fade-up mt-6 max-w-xl text-xl leading-snug text-fg-2" style={{ ["--d" as string]: 240 }}>
            A summary of my experience, skills, projects and achievements.
          </p>
          <div className="fade-up mt-8 flex flex-wrap gap-3" style={{ ["--d" as string]: 340 }}>
            <a href={site.resume.href} download={site.resume.fileName} className="btn btn-primary">
              <DownloadIcon className="arrow arrow-down" /> Download PDF
            </a>
            <a href={site.resume.href} className="btn">
              Open in browser <ArrowUpRight className="arrow arrow-up" />
            </a>
          </div>
        </div>

        <div className="fade-up lg:col-span-4 lg:col-start-9 lg:self-end" style={{ ["--d" as string]: 440 }}>
          <div className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line bg-surface-2 px-5 py-4">
              <span className="grid h-10 w-9 place-items-center rounded-md bg-accent-fill font-mono text-[0.66rem] font-semibold text-on-accent">
                PDF
              </span>
              <span className="min-w-0">
                <span className="block truncate font-mono text-[0.82rem]">{site.resume.fileName}</span>
                <span className="label">{site.resume.sizeLabel}</span>
              </span>
            </div>
            <dl className="divide-y divide-line px-5">
              <div className="py-3">
                <dt className="label">format</dt>
                <dd className="mt-1">PDF document</dd>
              </div>
              <div className="py-3">
                <dt className="label">web version</dt>
                <dd className="mt-1">
                  <Link href="/experience" className="link">
                    Experience, skills and achievements
                  </Link>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
