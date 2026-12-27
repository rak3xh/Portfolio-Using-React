import { getProject, projects } from "@/content/projects";
import { ogSize, renderOg } from "@/lib/og";

export const alt = "Project case study by Rakesh Mondal";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export default async function ProjectOpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug) ?? projects[0];
  return renderOg({
    eyebrow: `// case study · ${project.badge.toLowerCase()}`,
    title: project.title,
    subtitle: `${project.kind} · ${project.year}`,
    tags: project.stack.slice(0, 5),
  });
}
