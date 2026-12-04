import { ArrowUpRight, Star } from "lucide-react";
import type { RepoMetadata } from "@/lib/github";
import { cn } from "@/lib/utils";

function formatMonthYear(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

/** Hairline index of public repositories: name, description, metadata. */
export function RepoList({
  repos,
  className,
}: {
  repos: RepoMetadata[];
  className?: string;
}) {
  return (
    <ul className={cn("border-t border-border", className)}>
      {repos.map((repo) => {
        const pushed = formatMonthYear(repo.pushedAt);
        return (
          <li key={repo.nameWithOwner} className="border-b border-border">
            <a
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group grid gap-2 py-6 transition-colors duration-300 sm:grid-cols-12 sm:items-center sm:gap-6 sm:px-4 sm:hover:bg-surface/80"
            >
              <span className="truncate text-[17px] font-medium tracking-tight text-foreground transition-colors duration-300 group-hover:text-brand sm:col-span-4">
                {repo.name}
              </span>
              <span className="line-clamp-2 text-[15px] text-muted-foreground sm:col-span-5 sm:line-clamp-1">
                {repo.description?.trim() || (
                  <span className="text-muted-subtle">—</span>
                )}
              </span>
              <span className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-wider text-muted-subtle tabular-nums sm:col-span-3 sm:justify-end">
                {repo.primaryLanguage && <span>{repo.primaryLanguage.name}</span>}
                {repo.stargazerCount > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Star className="size-3" aria-hidden="true" />
                    <span className="sr-only">Stars:</span>
                    {repo.stargazerCount}
                  </span>
                )}
                {pushed && <span className="hidden lg:inline">{pushed}</span>}
                <ArrowUpRight
                  aria-hidden="true"
                  className="ml-auto size-4 transition-[transform,color] duration-300 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand sm:ml-0"
                />
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
