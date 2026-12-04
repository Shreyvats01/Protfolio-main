"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type {
  ContributionDay,
  ContributionWeek,
  RepoMetadata,
} from "@/lib/github";
import { computeLanguageBreakdown } from "@/lib/portfolio-helpers";
import { Eyebrow } from "@/components/primitives";
import { RepoList } from "@/components/repo-list";
import { cn } from "@/lib/utils";

function formatDayDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatContributionReadout(count: number): string {
  if (count <= 0) return "No public commits recorded";
  if (count === 1) return "Active commit day";
  return `${count} contributions`;
}

const HEAT_CLASSES = ["heat-0", "heat-1", "heat-2", "heat-3", "heat-4"];

function heatClass(count: number): string {
  if (count === 0) return HEAT_CLASSES[0];
  if (count <= 2) return HEAT_CLASSES[1];
  if (count <= 5) return HEAT_CLASSES[2];
  if (count <= 10) return HEAT_CLASSES[3];
  return HEAT_CLASSES[4];
}

type LanguageSlice = { name: string; percentage: number; color: string };

/**
 * Ranked languages take the site's warm chart palette rather than GitHub's
 * linguist colours, so the breakdown reads as part of the page.
 */
function getLanguageSlices(repos: RepoMetadata[]): LanguageSlice[] {
  const all = computeLanguageBreakdown(repos);
  const top = all.slice(0, 5).map((lang, i) => ({
    name: lang.name,
    percentage: lang.percentage,
    color: `var(--chart-${i + 1})`,
  }));
  const shown = top.reduce((sum, lang) => sum + lang.percentage, 0);
  if (all.length > top.length && shown < 100) {
    top.push({
      name: "Other",
      percentage: 100 - shown,
      color: "var(--border-strong)",
    });
  }
  return top;
}

function LanguageBreakdown({
  slices,
  repoCount,
}: {
  slices: LanguageSlice[];
  repoCount: number;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-baseline justify-between gap-4">
        <Eyebrow as="h3">Languages</Eyebrow>
        {repoCount > 1 && (
          <span className="font-mono text-eyebrow uppercase text-muted-subtle tabular-nums">
            {repoCount} public repositories
          </span>
        )}
      </div>
      <div
        role="img"
        aria-label={`Primary languages across public repositories: ${slices
          .map((s) => `${s.name} ${s.percentage}%`)
          .join(", ")}`}
        className="flex h-2.5 w-full gap-1"
      >
        {slices.map((slice) => (
          <div
            key={slice.name}
            style={{ flexGrow: slice.percentage, backgroundColor: slice.color }}
            className="h-full min-w-1.5 basis-0 rounded-full"
          />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-6">
        {slices.map((slice) => (
          <li key={slice.name} className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: slice.color }}
            />
            <span className="truncate text-[15px] text-foreground">
              {slice.name}
            </span>
            <span className="font-mono text-[12px] text-muted-subtle tabular-nums">
              {slice.percentage}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SectionIntro({
  eyebrow,
  title,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
      <div className="space-y-6 lg:col-span-7">
        <Eyebrow index="01">{eyebrow}</Eyebrow>
        <h2
          id="activity-calendar-heading"
          className="font-display text-display-lg font-normal text-foreground"
        >
          {title}
        </h2>
      </div>
      {aside && (
        <div className="lg:col-span-4 lg:col-start-9 lg:pb-2">{aside}</div>
      )}
    </div>
  );
}

export function Heatmap({
  weeks,
  discoveredRepos = [],
}: {
  weeks: ContributionWeek[];
  status?: "authenticated" | "public_fallback" | "unavailable";
  discoveredRepos?: RepoMetadata[];
}) {
  const [selectedDay, setSelectedDay] = useState<ContributionDay | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const allDays = weeks ? weeks.flatMap((w) => w.contributionDays) : [];
  const totalContributions = allDays.reduce(
    (sum, d) => sum + d.contributionCount,
    0
  );
  const hasRichCalendar = weeks && weeks.length > 0 && totalContributions > 1;

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [weeks.length]);

  const languageSlices = getLanguageSlices(discoveredRepos);
  const recentRepos = discoveredRepos.slice(0, 4);

  if (!hasRichCalendar) {
    return (
      <div>
        <SectionIntro
          eyebrow="Repositories"
          title={
            <>
              Recently <em className="text-brand">active.</em>
            </>
          }
          aside={
            <p className="max-w-md text-[1.0625rem] leading-relaxed text-muted-foreground">
              Language distribution and most recently updated public
              repositories.
            </p>
          }
        />

        <div className="mt-14 space-y-16 sm:mt-20">
          {languageSlices.length > 0 && (
            <LanguageBreakdown
              slices={languageSlices}
              repoCount={discoveredRepos.length}
            />
          )}
          {recentRepos.length > 0 && (
            <div className="space-y-6">
              <Eyebrow as="h3">Latest pushes</Eyebrow>
              <RepoList repos={recentRepos} />
            </div>
          )}
        </div>
      </div>
    );
  }

  const latestActiveDay =
    [...allDays].reverse().find((d) => d.contributionCount > 1) ||
    [...allDays].reverse().find((d) => d.contributionCount > 0) ||
    allDays[allDays.length - 1] ||
    null;
  const activeReadout = selectedDay || latestActiveDay;

  const legend = (
    <div
      role="img"
      aria-label="Contribution intensity scale from less to more"
      className="flex items-center gap-1.5 font-mono text-eyebrow uppercase text-muted-subtle"
    >
      <span className="mr-1">Less</span>
      {HEAT_CLASSES.map((cls) => (
        <span key={cls} className={cn("size-3 rounded-[3px]", cls)} />
      ))}
      <span className="ml-1">More</span>
    </div>
  );

  return (
    <div>
      <SectionIntro
        eyebrow="Contributions"
        title={
          <>
            {totalContributions.toLocaleString("en-US")} contributions{" "}
            <em className="text-brand">in the last year.</em>
          </>
        }
        aside={
          <p className="max-w-md text-[1.0625rem] leading-relaxed text-muted-foreground">
            Hover, tap, or focus any day to inspect its activity.
          </p>
        }
      />

      <div className="mt-14 rounded-2xl border border-border bg-surface p-5 shadow-soft sm:mt-20 sm:p-8">
        <TooltipProvider delay={50}>
          <div
            ref={scrollContainerRef}
            role="region"
            aria-label="GitHub contribution calendar"
            className="no-scrollbar overflow-x-auto p-1"
          >
            <div className="mx-auto flex w-max gap-[3px]">
              {weeks.map((week, weekIdx) => (
                <div
                  key={week.contributionDays[0]?.date || weekIdx}
                  className="flex shrink-0 flex-col gap-[3px]"
                >
                  {week.contributionDays.map((day) => {
                    const formattedDate = formatDayDate(day.date);
                    const countText = formatContributionReadout(
                      day.contributionCount
                    );
                    const isSelected = selectedDay?.date === day.date;

                    return (
                      <Tooltip key={day.date}>
                        <TooltipTrigger
                          render={
                            <button
                              type="button"
                              aria-label={`${countText} on ${formattedDate}`}
                              aria-pressed={isSelected}
                              onClick={() => setSelectedDay(day)}
                              onFocus={() => setSelectedDay(day)}
                              onMouseEnter={() => setSelectedDay(day)}
                              className={cn(
                                "size-3.5 rounded-[3px] transition-transform duration-200 ease-out-expo sm:size-[13px]",
                                heatClass(day.contributionCount),
                                isSelected
                                  ? "scale-110 outline-2 outline-offset-1 outline-foreground"
                                  : "hover:scale-110"
                              )}
                            />
                          }
                        />
                        <TooltipContent>
                          <p className="font-mono text-[11px] tabular-nums">
                            <span className="font-medium">{countText}</span> ·{" "}
                            {formattedDate}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </TooltipProvider>

        <div className="mt-6 flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          {activeReadout ? (
            <p
              aria-live="polite"
              className="font-mono text-[12px] text-muted-foreground tabular-nums"
            >
              <span className="text-foreground">
                {formatDayDate(activeReadout.date)}
              </span>
              <span aria-hidden="true" className="px-2 text-muted-subtle">
                ·
              </span>
              {activeReadout.contributionCount > 1 ? (
                <>
                  <span className="text-brand">
                    {activeReadout.contributionCount}
                  </span>{" "}
                  contributions
                </>
              ) : (
                formatContributionReadout(activeReadout.contributionCount)
              )}
            </p>
          ) : (
            <span />
          )}
          {legend}
        </div>
      </div>

      {languageSlices.length > 0 && (
        <div className="mt-16 sm:mt-20">
          <LanguageBreakdown
            slices={languageSlices}
            repoCount={discoveredRepos.length}
          />
        </div>
      )}
    </div>
  );
}
