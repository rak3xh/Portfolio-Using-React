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
}: {
  title?: string;
  description: string;
  path: string;
  type?: "website" | "article" | "profile";
}): Metadata {
  const fullTitle = title ? `${title} — ${site.name}` : `${site.name} — ${site.role}`;
  // Default share image. Routes with their own opengraph-image file override it
  // (file-based metadata takes precedence over config-based metadata).
  const image = { url: "/opengraph-image", width: 1200, height: 630, alt: `${site.name}, ${site.role}` };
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
