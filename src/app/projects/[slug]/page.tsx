import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getRepoStats } from "@/lib/github";
import {
  getAdjacentProjects,
  splitFirstSentence,
} from "@/lib/portfolio-helpers";
import { ProjectDiagram } from "@/components/project-diagram";
import { GithubIcon } from "@/components/icons";
import {
  getProjectLinks,
  type ProjectEntry,
} from "@/components/project-card";
import {
  ButtonArrow,
  Container,
  Eyebrow,
  buttonStyles,
} from "@/components/primitives";
import { cn } from "@/lib/utils";
import projectsData from "@/data/projects.json";

const projects = projectsData as ProjectEntry[];

const rise = (i: number) => ({ "--rise-i": i }) as CSSProperties;
const pad = (n: number) => String(n).padStart(2, "0");

export function generateStaticParams() {
  return projects.map((project) => ({
    slug: project.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.id === slug);

  if (!project) {
    return {
      title: "Project Not Found",
    };
  }

  return {
    title: project.title,
    description: project.summary,
    alternates: {
      canonical: `/projects/${project.id}`,
    },
  };
}

function formatMonthYear(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = projects.find((p) => p.id === slug);

  if (!project) {
    notFound();
  }

  const repoStats = await getRepoStats(project.repo);
  const { previous, next } = getAdjacentProjects(projects, project.id);
  const { sourceHref, demoHref } = getProjectLinks(project, repoStats);
  const figure = projects.indexOf(project) + 1;

  const [overviewLead, overviewRest] = splitFirstSentence(
    project.overview || ""
  );
  const decisions = project.decisions ?? [];

  const specs = [
    { label: "Category", value: project.category || "Project" },
    { label: "Stack", value: project.tags.join(" · ") },
    { label: "Repository", value: project.repo },
    {
      label: "Updated",
      value: formatMonthYear(repoStats?.pushedAt),
    },
    {
      label: "Stars",
      value:
        repoStats && repoStats.stargazerCount > 0
          ? repoStats.stargazerCount.toLocaleString("en-US")
          : null,
    },
  ].filter((spec): spec is { label: string; value: string } =>
    Boolean(spec.value)
  );

  return (
    <article>
      {/* -------------------------------------------------------- Masthead */}
      <header className="relative isolate -mt-[var(--header-h)] overflow-x-clip">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[28rem] -right-[26rem] -z-10 size-[62rem] bg-glow"
        />
        <Container className="pt-[calc(var(--header-h)+1.5rem)] pb-16 sm:pt-[calc(var(--header-h)+3rem)] sm:pb-20 lg:pt-[calc(var(--header-h)+4rem)] lg:pb-24">
          <Link
            href="/projects"
            className="group -ml-1 inline-flex min-h-11 items-center gap-2 px-1 font-mono text-eyebrow uppercase text-muted-subtle transition-colors duration-300 hover:text-foreground"
          >
            <ArrowLeft
              aria-hidden="true"
              className="size-3.5 transition-transform duration-300 ease-out-expo group-hover:-translate-x-0.5"
            />
            All projects
          </Link>

          <div className="mt-10 sm:mt-14">
            <Eyebrow index={pad(figure)} className="rise">
              {project.category || "Project"}
            </Eyebrow>
            <h1
              style={rise(1)}
              className="rise mt-7 max-w-[15ch] font-display text-display-xl font-normal text-foreground"
            >
              {project.title}
            </h1>

            <div className="mt-10 grid gap-10 lg:mt-12 lg:grid-cols-12 lg:items-end lg:gap-12">
              <p
                style={rise(2)}
                className="rise max-w-2xl text-lead text-muted-foreground lg:col-span-7"
              >
                {project.summary}
              </p>
              <div
                style={rise(3)}
                className="rise flex flex-wrap gap-3 lg:col-span-5 lg:justify-end"
              >
                <a
                  href={sourceHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonStyles({ size: "lg" })}
                >
                  <GithubIcon className="size-4" />
                  View source
                  <ButtonArrow external />
                </a>
                {demoHref && (
                  <a
                    href={demoHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonStyles({ variant: "secondary", size: "lg" })}
                  >
                    Live demo
                    <ButtonArrow external />
                  </a>
                )}
              </div>
            </div>
          </div>
        </Container>
      </header>

      {/* --------------------------------------------------- Architecture */}
      {project.diagramType && (
        <section
          aria-labelledby="architecture-heading"
          className="pb-20 sm:pb-28 lg:pb-32"
        >
          <Container>
            <div className="mb-5 flex items-end justify-between gap-6">
              <h2
                id="architecture-heading"
                className="font-mono text-eyebrow uppercase text-muted-subtle"
              >
                <span className="text-brand">Fig. {pad(figure)}</span>
                <span aria-hidden="true"> — </span>
                <span className="sr-only">: </span>
                How it works
              </h2>
              <p className="hidden font-mono text-eyebrow uppercase text-muted-subtle sm:block">
                Hover or tap a stage
              </p>
            </div>
            <ProjectDiagram type={project.diagramType} title={project.title} />
          </Container>
        </section>
      )}

      {/* ------------------------------------------------------- Overview */}
      <section
        aria-labelledby="overview-heading"
        className="border-t border-border py-20 sm:py-28 lg:py-32"
      >
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <Eyebrow as="h2" id="overview-heading" index="01">
                Overview
              </Eyebrow>
              <dl className="mt-10 border-t border-border">
                {specs.map((spec) => (
                  <div
                    key={spec.label}
                    className="flex items-baseline justify-between gap-6 border-b border-border py-4"
                  >
                    <dt className="shrink-0 font-mono text-eyebrow uppercase text-muted-subtle">
                      {spec.label}
                    </dt>
                    <dd className="min-w-0 text-right text-[15px] text-foreground [overflow-wrap:anywhere]">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="lg:col-span-7 lg:col-start-6">
              {project.overview ? (
                <p className="text-[1.25rem] leading-[1.6] tracking-[-0.01em] text-muted-foreground sm:text-[1.4375rem] sm:leading-[1.55]">
                  <span className="text-foreground">{overviewLead}</span>
                  {overviewRest && <> {overviewRest}</>}
                </p>
              ) : (
                <p className="text-lead text-muted-foreground">
                  {project.summary}
                </p>
              )}
              {project.detail && (
                <p className="mt-8 max-w-xl border-l-2 border-brand/50 pl-5 text-[15px] leading-relaxed text-muted-foreground">
                  {project.detail}
                </p>
              )}
            </div>
          </div>
        </Container>
      </section>

      {/* ------------------------------------------------------ Decisions */}
      {decisions.length > 0 && (
        <section
          aria-labelledby="decisions-heading"
          className="border-t border-border py-20 sm:py-28 lg:py-32"
        >
          <Container>
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-4">
                <Eyebrow as="h2" id="decisions-heading" index="02">
                  Implementation details
                </Eyebrow>
              </div>

              <ol className="lg:col-span-7 lg:col-start-6">
                {decisions.map((decision, idx) => (
                  <li
                    key={decision.title}
                    className="grid gap-4 border-t border-border py-9 first:border-t-0 first:pt-0 last:pb-0 sm:grid-cols-[4.5rem_1fr] sm:gap-6"
                  >
                    <span
                      aria-hidden="true"
                      className="font-display text-[2.25rem] leading-[0.9] text-brand tabular-nums"
                    >
                      {pad(idx + 1)}
                    </span>
                    <div className="space-y-3">
                      <h3 className="text-[1.1875rem] font-medium tracking-[-0.01em] text-foreground">
                        {decision.title}
                      </h3>
                      <p className="max-w-[62ch] text-body leading-relaxed text-muted-foreground">
                        {decision.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </Container>
        </section>
      )}

      {/* ------------------------------------------- Adjacent projects */}
      <nav aria-label="More projects" className="border-t border-border">
        <Container className="grid sm:grid-cols-2">
          <AdjacentLink direction="previous" project={previous} />
          <AdjacentLink direction="next" project={next} />
        </Container>
      </nav>
    </article>
  );
}

function AdjacentLink({
  direction,
  project,
}: {
  direction: "previous" | "next";
  project: ProjectEntry | null;
}) {
  const isNext = direction === "next";
  const Icon = isNext ? ArrowRight : ArrowLeft;
  const label = project
    ? isNext
      ? "Next project"
      : "Previous project"
    : "Index";

  return (
    <Link
      href={project ? `/projects/${project.id}` : "/projects"}
      className={cn(
        "group flex flex-col gap-5 py-12 sm:py-16",
        isNext
          ? "border-t border-border sm:items-end sm:border-t-0 sm:border-l sm:pl-10 sm:text-right"
          : "sm:pr-10"
      )}
    >
      <span className="inline-flex items-center gap-2 font-mono text-eyebrow uppercase text-muted-subtle transition-colors duration-300 group-hover:text-brand">
        {!isNext && (
          <Icon
            aria-hidden="true"
            className="size-3.5 transition-transform duration-300 ease-out-expo group-hover:-translate-x-0.5"
          />
        )}
        {label}
        {isNext && (
          <Icon
            aria-hidden="true"
            className="size-3.5 transition-transform duration-300 ease-out-expo group-hover:translate-x-0.5"
          />
        )}
      </span>
      <span className="font-display text-display-sm text-foreground transition-colors duration-300 group-hover:text-brand">
        {project ? project.title : "All projects"}
      </span>
    </Link>
  );
}
