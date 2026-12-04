import type { Metadata } from "next";
import { getGithubPortfolioData } from "@/lib/github";
import { siteConfig } from "@/lib/site-config";
import { ProjectsCatalogue } from "@/components/projects-catalogue";
import { PageHeader } from "@/components/page-header";
import { Container } from "@/components/primitives";
import type { ProjectEntry } from "@/components/project-card";
import projectsData from "@/data/projects.json";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Selected Rust, Solana, and backend projects built by Shrey Vats.",
  alternates: {
    canonical: "/projects",
  },
};

export default async function ProjectsPage() {
  const githubData = await getGithubPortfolioData(siteConfig.handle);
  const curatedProjects = projectsData as ProjectEntry[];

  const curatedSlugs = new Set(
    curatedProjects.map((p) => p.repo.toLowerCase())
  );

  const extraRepos = githubData.discoveredRepos
    .filter(
      (repo) =>
        !curatedSlugs.has(repo.nameWithOwner.toLowerCase()) &&
        repo.name.toLowerCase() !== siteConfig.handle.toLowerCase() &&
        !/p(?:ro|or)tfolio/i.test(repo.name)
    )
    .slice(0, 6);

  return (
    <>
      <PageHeader
        eyebrow="Projects"
        title={
          <>
            Selected <em className="text-brand">work.</em>
          </>
        }
        description="Rust tools, Solana programs, and backend services I have built to learn how systems work."
      />

      <section aria-label="Project catalogue" className="pb-24 sm:pb-32 lg:pb-40">
        <Container>
          <ProjectsCatalogue
            projects={curatedProjects}
            repoMap={githubData.repoMap}
            extraRepos={extraRepos}
          />
        </Container>
      </section>
    </>
  );
}
