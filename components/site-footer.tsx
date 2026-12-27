import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { GitHubIcon, LinkedInIcon } from "@/components/icons";
import { site } from "@/content/site";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-28 border-t border-line bg-bg-2">
      <div className="shell grid gap-10 py-12 md:grid-cols-[1.2fr_1fr_auto]">
        <div>
          <div className="flex items-center gap-3">
            <BrandLogo className="h-9 text-fg" label="rak3xh logo" />
            <p className="font-display text-2xl font-semibold tracking-[-0.02em]">Rakesh Mondal</p>
          </div>
          <p className="mt-2 max-w-sm text-[0.95rem] text-fg-2">
            Software Engineer building Windows applications in C++, C# and .NET.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-8 gap-y-2 text-[0.92rem]">
            <li><Link className="link" href="/#work">Work</Link></li>
            <li><Link className="link" href="/experience">Experience</Link></li>
            <li><Link className="link" href="/#skills">Skills</Link></li>
            <li><Link className="link" href="/resume">Résumé</Link></li>
            <li><Link className="link" href="/#about">About</Link></li>
            <li><a className="link" href={`mailto:${site.email}`}>Email</a></li>
          </ul>
        </nav>
        <div className="flex items-start gap-2">
          <a href={site.links.github} rel="me" aria-label="GitHub" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-fg-2 transition-colors hover:text-fg">
            <GitHubIcon />
          </a>
          <a href={site.links.linkedin} rel="me" aria-label="LinkedIn" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-fg-2 transition-colors hover:text-fg">
            <LinkedInIcon />
          </a>
        </div>
      </div>
      <div className="shell flex flex-wrap justify-between gap-2 border-t border-line py-5">
        <p className="label">© {year} Rakesh Mondal</p>
        <p className="label">
          Built with Next.js ·{" "}
          <a className="link" href="https://github.com/rak3xh/Portfolio-Using-React">
            view source
          </a>
        </p>
      </div>
    </footer>
  );
}
