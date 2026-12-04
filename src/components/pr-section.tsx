"use client";

import type { ReactNode } from "react";
import {
  ArrowUpRight,
  CircleDot,
  CircleSlash,
  GitMerge,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Eyebrow } from "@/components/primitives";
import { RepoList } from "@/components/repo-list";
import type { PullRequestNode, RepoMetadata } from "@/lib/github";
import { extractPrNumber, getVisiblePrTabs } from "@/lib/portfolio-helpers";

function formatShortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const STATE_STYLES: Record<
  PullRequestNode["state"],
  { label: string; className: string; Icon: typeof GitMerge }
> = {
  MERGED: { label: "Merged", className: "text-merged", Icon: GitMerge },
  OPEN: { label: "Open", className: "text-success", Icon: CircleDot },
  CLOSED: { label: "Closed", className: "text-muted-subtle", Icon: CircleSlash },
};

function StateIndicator({ state }: { state: PullRequestNode["state"] }) {
  const { label, className, Icon } = STATE_STYLES[state] ?? STATE_STYLES.CLOSED;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-wider whitespace-nowrap ${className}`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

function PrList({ prs }: { prs: PullRequestNode[] }) {
  return (
    <ul className="border-t border-border">
      {prs.map((pr) => {
        const formattedDate = formatShortDate(pr.createdAt);
        const prNumber = extractPrNumber(pr.url);
        const showPrNumber = prNumber && prNumber !== "#1" && prNumber !== "#0";

        return (
          <li key={pr.url} className="border-b border-border">
            <a
              href={pr.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col gap-3 py-6 transition-colors duration-300 sm:px-4 sm:hover:bg-surface/80"
            >
              <span className="flex items-center justify-between gap-4 tabular-nums">
                <span className="flex min-w-0 items-center gap-3">
                  <StateIndicator state={pr.state} />
                  <span className="hidden truncate font-mono text-[12px] text-muted-foreground sm:inline">
                    {pr.repository.nameWithOwner}
                  </span>
                  {showPrNumber && (
                    <span className="hidden shrink-0 font-mono text-[12px] text-muted-subtle sm:inline">
                      {prNumber}
                    </span>
                  )}
                </span>
                <span className="flex shrink-0 items-center gap-2 font-mono text-[12px] text-muted-subtle">
                  {formattedDate && <span>{formattedDate}</span>}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 transition-[transform,color] duration-300 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand"
                  />
                </span>
              </span>

              <span className="text-[17px] leading-snug font-medium tracking-tight text-foreground transition-colors duration-300 group-hover:text-brand">
                {pr.title}
              </span>

              <span className="flex items-center justify-between gap-2 font-mono text-[12px] text-muted-foreground sm:hidden">
                <span className="truncate">{pr.repository.nameWithOwner}</span>
                {showPrNumber && (
                  <span className="shrink-0 text-muted-subtle">{prNumber}</span>
                )}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function SectionIntro({ title }: { title: ReactNode }) {
  return (
    <div className="space-y-6">
      <Eyebrow index="02">Pull requests</Eyebrow>
      <h2
        id="recent-prs-heading"
        className="font-display text-display-md font-normal text-foreground"
      >
        {title}
      </h2>
    </div>
  );
}

export function PrSection({
  openPrs,
  closedPrs,
  mergedPrs,
  discoveredRepos = [],
}: {
  openPrs: PullRequestNode[];
  closedPrs: PullRequestNode[];
  mergedPrs: PullRequestNode[];
  status?: "authenticated" | "public_fallback" | "unavailable";
  discoveredRepos?: RepoMetadata[];
}) {
  const visibleTabs = getVisiblePrTabs({ mergedPrs, openPrs, closedPrs });
  const defaultTab = visibleTabs[0]?.id || "merged";

  if (visibleTabs.length === 0) {
    const fallbackRepos = discoveredRepos.slice(0, 5);
    return (
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <SectionIntro
            title={
              <>
                Recent repository <em className="text-brand">updates.</em>
              </>
            }
          />
        </div>
        <div className="lg:col-span-8">
          {fallbackRepos.length > 0 ? (
            <RepoList repos={fallbackRepos} />
          ) : (
            <p className="border-y border-border py-8 text-[15px] text-muted-foreground">
              Public pull requests and repository history are synchronized on
              GitHub.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <Tabs defaultValue={defaultTab} className="gap-0">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="space-y-10 lg:col-span-4">
          <SectionIntro
            title={
              <>
                Recent <em className="text-brand">pull requests.</em>
              </>
            }
          />
          {visibleTabs.length > 1 && (
            <TabsList aria-label="Filter pull requests by state">
              {visibleTabs.map((tab) => (
                <TabsTrigger key={tab.id} value={tab.id} className="tabular-nums">
                  {tab.label}
                  {tab.badgeText && (
                    <span className="font-mono text-[10.5px] opacity-70">
                      {tab.badgeText}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          )}
        </div>

        <div className="lg:col-span-8">
          {visibleTabs.map((tab) => (
            <TabsContent key={tab.id} value={tab.id} className="w-full">
              <PrList prs={tab.prs} />
            </TabsContent>
          ))}
        </div>
      </div>
    </Tabs>
  );
}
