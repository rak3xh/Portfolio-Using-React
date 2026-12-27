import type { Metadata } from "next";
import { site } from "@/content/site";

/**
 * Builds consistent per-page metadata: one canonical URL, matching Open Graph
 * and Twitter tags. All URLs are resolved against `metadataBase` (the
 * production domain), so no development host can leak into the output.
 */
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  image: imagePath = "/opengraph-image",
}: {
  title?: string;
  description: string;
  path: string;
  type?: "website" | "article" | "profile";
  /** Share image route; defaults to the site-wide card. */
  image?: string;
}): Metadata {
  const fullTitle = title ? `${title} — ${site.name}` : `${site.name} — ${site.role}`;
  // Config-based images take precedence over a route's opengraph-image file,
  // so pages with their own card must pass its path explicitly.
  const image = { url: imagePath, width: 1200, height: 630, alt: title ? `${title}, ${site.name}` : `${site.name}, ${site.role}` };
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      url: path,
      siteName: site.name,
      locale: "en_IN",
      title: fullTitle,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image.url],
    },
  };
}
