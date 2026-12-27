import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <div className="page-enter relative isolate overflow-hidden">
      <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10" />
      <div className="shell pt-16 pb-10 md:pt-24">
        <p className="label">{"// error · 404"}</p>
        <h1 className="display mt-6 text-[clamp(3.6rem,12vw,10rem)] leading-[0.88]">
          <span className="word">
            <span style={{ ["--d" as string]: 60 }}>
              404<span className="text-accent">.</span>
            </span>
          </span>
        </h1>
        <p className="fade-up mt-6 font-display text-[clamp(1.5rem,3vw,2.4rem)] font-semibold tracking-[-0.025em]" style={{ ["--d" as string]: 200 }}>
          This page doesn&apos;t exist.
        </p>
        <p className="fade-up mt-3 max-w-xl text-lg text-fg-2" style={{ ["--d" as string]: 280 }}>
          It may have moved when this site was rebuilt. Everything worth seeing is one click away.
        </p>
        <div className="fade-up mt-8 flex flex-wrap gap-3" style={{ ["--d" as string]: 360 }}>
          <Link href="/" className="btn btn-primary">
            Back to home <ArrowRight className="arrow" />
          </Link>
          <Link href="/#work" className="btn">
            Selected work
          </Link>
        </div>
      </div>
    </div>
  );
}
