import Link from "next/link";
import { ArrowRight, ArrowUpRight, Star } from "lucide-react";
import type { RepoMetadata } from "@/lib/github";
import { ProjectPlate } from "@/components/project-plate";
import { Tag } from "@/components/primitives";
import { cn } from "@/lib/utils";

export type ProjectDecision = {
  title: string;
  body: string;
};

export type ProjectEntry = {
  id: string;
  title: string;
  category?: string;
  summary: string;
  detail?: string;
  overview?: string;
  decisions?: ProjectDecision[];
  diagramType?: string;
  repo: string;
  demoUrl?: string;
  projectUrl?: string;
  tags: string[];
  featured?: boolean;
};

export function getProjectLinks(
  project: ProjectEntry,
  repoStats?: RepoMetadata | null
) {
  const sourceHref =
    repoStats?.url ||
    project.projectUrl ||
    (project.repo
      ? `https://github.com/${project.repo}`
      : "https://github.com/shreyvats01");

  const rawDemoUrl =
    project.demoUrl?.trim() || repoStats?.homepageUrl?.trim() || "";
  const demoHref =
    rawDemoUrl !== "" &&
    rawDemoUrl !== "https://demo.url" &&
    rawDemoUrl.startsWith("http")
      ? rawDemoUrl
      : null;

  return { sourceHref, demoHref };
}

function ExternalLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="group/ext relative z-10 inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground sm:min-h-0"
    >
      {children}
      <ArrowUpRight
        aria-hidden="true"
        className="size-3.5 transition-transform duration-300 ease-out-expo group-hover/ext:-translate-y-0.5 group-hover/ext:translate-x-0.5"
      />
    </a>
  );
}

export function ProjectCard({
  project,
  repoStats,
  figure,
  variant = "default",
  headingLevel = "h3",
}: {
  project: ProjectEntry;
  repoStats?: RepoMetadata | null;
  figure: number;
  variant?: "default" | "feature";
  headingLevel?: "h2" | "h3";
}) {
  const detailHref = `/projects/${project.id}`;
  const { sourceHref, demoHref } = getProjectLinks(project, repoStats);
  const Heading = headingLevel;
  const feature = variant === "feature";
  const visibleTags = project.tags.slice(0, feature ? 4 : 3);

  return (
    <article
      className={cn(
        "group plate-host relative",
        feature
          ? "grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-14"
          : "flex flex-col"
      )}
    >
      <ProjectPlate
        project={project}
        figure={figure}
        className={cn(
          "transition-[box-shadow,border-color] duration-700 ease-out-expo group-hover:border-border-strong group-hover:shadow-lift",
          feature ? "aspect-[4/3] sm:aspect-[16/10] lg:col-span-7" : "aspect-[16/10]"
        )}
      />

      <div
        className={cn(
          "flex flex-col",
          feature ? "lg:col-span-5" : "mt-7 flex-1"
        )}
      >
        <div className="flex items-center justify-between gap-3 font-mono text-eyebrow uppercase text-muted-subtle">
          <p className="flex min-w-0 items-center gap-2">
            <span className="text-brand">{project.category || "Project"}</span>
            {repoStats?.primaryLanguage && (
              <>
                <span aria-hidden="true">/</span>
                <span className="truncate">{repoStats.primaryLanguage.name}</span>
              </>
            )}
          </p>
          {repoStats && repoStats.stargazerCount > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
              <Star className="size-3" aria-hidden="true" />
              <span>{repoStats.stargazerCount}</span>
              <span className="sr-only">stars</span>
            </span>
          )}
        </div>

        <Heading
          className={cn(
            "mt-4 font-display font-normal text-foreground",
            feature ? "text-display-md" : "text-display-sm"
          )}
        >
          <Link
            href={detailHref}
            className="rounded-sm after:absolute after:inset-0 after:rounded-2xl after:content-['']"
          >
            {project.title}
          </Link>
        </Heading>

        <p
          className={cn(
            "mt-4 leading-relaxed text-muted-foreground",
            feature ? "text-[1.0625rem]" : "text-[15px]"
          )}
        >
          {project.summary}
        </p>

        <ul
          className={cn("mt-6 flex flex-wrap gap-2", !feature && "mb-8")}
          aria-label="Stack"
        >
          {visibleTags.map((tag) => (
            <li key={tag}>
              <Tag>{tag}</Tag>
            </li>
          ))}
        </ul>

        <div
          className={cn(
            "flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-border pt-5",
            feature ? "mt-10" : "mt-auto"
          )}
        >
          <span
            aria-hidden="true"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-foreground sm:min-h-0"
          >
            <span className="link-underline-group">Read case study</span>
            <ArrowRight className="size-3.5 text-brand transition-transform duration-300 ease-out-expo group-hover:translate-x-1" />
          </span>
          <span className="ml-auto flex items-center gap-5">
            <ExternalLink
              href={sourceHref}
              label={`Source code for ${project.title} on GitHub`}
            >
              Source
            </ExternalLink>
            {demoHref && (
              <ExternalLink href={demoHref} label={`Live demo of ${project.title}`}>
                Demo
              </ExternalLink>
            )}
          </span>
        </div>
      </div>
    </article>
  );
}
