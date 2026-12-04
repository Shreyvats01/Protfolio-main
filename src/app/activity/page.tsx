import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { getGithubPortfolioData } from "@/lib/github";
import { siteConfig } from "@/lib/site-config";
import { StatsBar } from "@/components/stats-bar";
import { Heatmap } from "@/components/heatmap";
import { PrSection } from "@/components/pr-section";
import { PageHeader } from "@/components/page-header";
import { Container, TextLink } from "@/components/primitives";

export const metadata: Metadata = {
  title: "GitHub Activity",
  description:
    "Open-source contributions, repositories, and recent pull requests by Shrey Vats.",
  alternates: {
    canonical: "/activity",
  },
};

export default async function ActivityPage() {
  const githubData = await getGithubPortfolioData(siteConfig.handle);

  return (
    <>
      <PageHeader
        eyebrow="Activity"
        title={
          <>
            GitHub <em className="text-brand">activity.</em>
          </>
        }
        description={
          <>
            <p>
              Public repository totals, contribution history, and pull requests
              from @{siteConfig.handle}.
            </p>
            <TextLink
              href={siteConfig.socials.github}
              external
              className="mt-5"
            >
              github.com/{siteConfig.handle}
            </TextLink>
          </>
        }
      />

      <section aria-label="Summary" className="pb-20 sm:pb-28 lg:pb-32">
        <Container>
          <div style={{ "--rise-i": 3 } as CSSProperties} className="rise">
            <StatsBar
              prs={githubData.stats.prs}
              contributions={githubData.stats.contributions}
              repos={githubData.stats.repos}
              stars={githubData.stats.stars}
              discoveredRepos={githubData.discoveredRepos}
            />
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="activity-calendar-heading"
        className="pb-20 sm:pb-28 lg:pb-32"
      >
        <Container>
          <Heatmap
            weeks={githubData.weeks}
            status={githubData.status}
            discoveredRepos={githubData.discoveredRepos}
          />
        </Container>
      </section>

      <section
        aria-labelledby="recent-prs-heading"
        className="border-t border-border py-20 sm:py-28 lg:py-32"
      >
        <Container>
          <PrSection
            openPrs={githubData.openPrs}
            closedPrs={githubData.closedPrs}
            mergedPrs={githubData.mergedPrs}
            status={githubData.status}
            discoveredRepos={githubData.discoveredRepos}
          />
        </Container>
      </section>
    </>
  );
}
