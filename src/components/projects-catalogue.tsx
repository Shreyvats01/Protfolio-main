"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ProjectCard, type ProjectEntry } from "@/components/project-card";
import { Eyebrow, TextLink } from "@/components/primitives";
import { RepoList } from "@/components/repo-list";
import {
  filterProjectsByCategory,
  getCategoryCounts,
} from "@/lib/portfolio-helpers";
import type { RepoMetadata } from "@/lib/github";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Solana", "Backend", "Systems & Rust"] as const;

export function ProjectsCatalogue({
  projects,
  repoMap,
  extraRepos,
}: {
  projects: ProjectEntry[];
  repoMap: Record<string, RepoMetadata>;
  extraRepos: RepoMetadata[];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const prefersReducedMotion = useReducedMotion();

  const categoryCounts = useMemo(
    () => getCategoryCounts(projects, CATEGORIES),
    [projects]
  );

  const filteredProjects = useMemo(
    () => filterProjectsByCategory(projects, selectedCategory),
    [projects, selectedCategory]
  );

  // An odd number of projects leads with a full-width feature so the
  // two-column grid below always closes evenly.
  const leadWithFeature = filteredProjects.length % 2 === 1;

  return (
    <div className="space-y-24 sm:space-y-32">
      <div>
        {/* Filter bar */}
        <div className="flex flex-col gap-5 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter projects by category"
            className="no-scrollbar -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0"
          >
            <div className="inline-flex items-center gap-0.5 rounded-full border border-border bg-surface/70 p-1 shadow-soft">
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                const count = categoryCounts[category] ?? 0;
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(category)}
                    className={cn(
                      "relative inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[13.5px] transition-colors duration-300 sm:h-9",
                      active
                        ? "text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="project-category-pill"
                        aria-hidden="true"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 380, damping: 32 }
                        }
                        className="absolute inset-0 rounded-full bg-primary shadow-soft"
                      />
                    )}
                    <span className="relative z-10">{category}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "relative z-10 font-mono text-[10.5px] tabular-nums",
                        active ? "text-primary-foreground/70" : "text-muted-subtle"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <p
            aria-live="polite"
            className="font-mono text-eyebrow uppercase text-muted-subtle"
          >
            Showing {filteredProjects.length} of {projects.length}
          </p>
        </div>

        {/* Project grid */}
        <div className="mt-14 grid gap-x-10 gap-y-20 sm:mt-16 md:grid-cols-2 lg:gap-x-14 lg:gap-y-24">
          <AnimatePresence mode="popLayout" initial={false}>
            {filteredProjects.map((project, index) => {
              const isFeature = leadWithFeature && index === 0;
              return (
                <motion.div
                  key={project.id}
                  layout={prefersReducedMotion ? false : "position"}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 12, filter: "blur(4px)" }
                  }
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -8, filter: "blur(4px)" }
                  }
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className={cn(
                    "flex [&>article]:w-full",
                    isFeature && "md:col-span-2"
                  )}
                >
                  <ProjectCard
                    project={project}
                    repoStats={repoMap[project.repo.toLowerCase()] || null}
                    figure={projects.indexOf(project) + 1}
                    variant={isFeature ? "feature" : "default"}
                    headingLevel="h2"
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Supplemental repositories */}
      {extraRepos.length > 0 && selectedCategory === "All" && (
        <section aria-labelledby="other-repos-heading" className="space-y-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-5">
              <Eyebrow>Index</Eyebrow>
              <h2
                id="other-repos-heading"
                className="font-display text-display-md font-normal text-foreground"
              >
                More on <em className="text-brand">GitHub.</em>
              </h2>
            </div>
            <TextLink
              href={`${siteConfig.socials.github}?tab=repositories`}
              external
            >
              All repositories
            </TextLink>
          </div>

          <RepoList repos={extraRepos} />
        </section>
      )}
    </div>
  );
}
