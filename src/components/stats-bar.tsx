"use client";

import { useEffect, useState } from "react";
import type { RepoMetadata } from "@/lib/github";
import { buildActivityStats } from "@/lib/portfolio-helpers";
import { cn } from "@/lib/utils";

export function CountUp({
  to,
  className,
}: {
  to: number | null;
  className?: string;
}) {
  const [count, setCount] = useState<number>(to ?? 0);

  useEffect(() => {
    if (to === null || to <= 0) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      return;
    }

    let animationFrameId: number;
    const duration = 900;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      setCount(Math.round(eased * to));

      if (progress < 1) {
        animationFrameId = window.requestAnimationFrame(step);
      } else {
        setCount(to);
      }
    };

    animationFrameId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [to]);

  if (to === null) {
    return <span className={className}>—</span>;
  }

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const displayValue = to === 0 || prefersReducedMotion ? to : count;

  return (
    <span className={className}>{displayValue.toLocaleString("en-US")}</span>
  );
}

// Hairline dividers for a 2-up grid on small screens and 4-up on large ones.
const CELL_EDGES = [
  "pr-5 sm:pr-8 border-b lg:border-b-0",
  "border-l pl-5 sm:pl-8 border-b lg:border-b-0 lg:pr-8",
  "pr-5 sm:pr-8 lg:border-l lg:pl-8",
  "border-l pl-5 sm:pl-8",
];

export function StatsBar({
  prs,
  contributions,
  repos,
  stars,
  discoveredRepos = [],
}: {
  prs: number | null;
  contributions: number | null;
  repos: number | null;
  stars: number | null;
  discoveredRepos?: RepoMetadata[];
}) {
  const items = buildActivityStats(
    { prs, contributions, repos, stars },
    discoveredRepos
  );

  return (
    <dl className="grid grid-cols-2 border-y border-border lg:grid-cols-4">
      {items.map((item, idx) => (
        <div
          key={item.id}
          className={cn(
            "flex min-w-0 flex-col gap-8 border-border py-8 sm:gap-10 sm:py-10",
            CELL_EDGES[idx % CELL_EDGES.length]
          )}
        >
          <dt className="truncate font-mono text-eyebrow uppercase text-muted-subtle">
            {item.label}
          </dt>
          <dd className="mt-auto min-w-0">
            {item.kind === "number" ? (
              <CountUp
                to={item.numericValue}
                className="block font-display text-[3.25rem] leading-[0.9] text-foreground tabular-nums sm:text-[4.5rem]"
              />
            ) : (
              <span className="block font-display text-[1.625rem] leading-[1.05] text-foreground sm:text-[2.125rem]">
                {item.textValue}
              </span>
            )}
            <span className="mt-3 block truncate text-sm text-muted-foreground">
              {item.note}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
