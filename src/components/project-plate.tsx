import { Fragment } from "react";
import { getDiagramConfig, stageName } from "@/data/diagrams";
import type { ProjectEntry } from "@/components/project-card";
import { cn } from "@/lib/utils";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A blueprint-style "figure" generated from a project's architecture stages.
 * Purely presentational: it scales with its container (CSS container queries)
 * and animates a signal along its connectors when a parent `.plate-host` is
 * hovered.
 */
export function ProjectPlate({
  project,
  figure,
  className,
}: {
  project: Pick<ProjectEntry, "title" | "category" | "diagramType">;
  figure: number;
  className?: string;
}) {
  const config = getDiagramConfig(project.diagramType || "", project.title);
  const { steps } = config;
  // Four or more stages leave less room per node: wrap labels to two lines
  // and hold the stage names back until the plate is wide.
  const dense = steps.length > 3;

  return (
    <div
      role="img"
      aria-label={`Architecture sketch of ${project.title}: ${steps
        .map((s) => s.short)
        .join(", then ")}.`}
      className={cn(
        "@container relative isolate flex flex-col overflow-hidden rounded-2xl border border-border bg-surface-2",
        className
      )}
    >
      {/* Blueprint dot grid with a soft vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-dots [mask-image:radial-gradient(ellipse_80%_75%_at_50%_50%,#000_35%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 -z-10 h-[90%] w-[70%] -translate-x-1/2 -translate-y-1/2 bg-glow"
      />

      <div
        aria-hidden="true"
        className="flex items-start justify-between gap-4 p-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-subtle @md:p-6"
      >
        <span className="shrink-0">Fig. {pad(figure)}</span>
        <span className="truncate">{config.header}</span>
      </div>

      <ol
        aria-hidden="true"
        className="flex flex-1 items-center px-4 @md:px-6 @2xl:px-10"
      >
        {steps.map((step, index) => {
          const accent = Boolean(step.accent);
          return (
            <Fragment key={step.step}>
              <li
                style={{ transitionDelay: `${index * 70}ms` }}
                className={cn(
                  "relative flex min-w-0 flex-1 flex-col gap-2.5 rounded-xl border bg-card p-2.5 shadow-soft transition-transform duration-700 ease-out-expo group-hover:-translate-y-1.5 @md:gap-3 @md:p-3.5 @2xl:p-4",
                  accent
                    ? "border-brand/55 ring-4 ring-brand-soft"
                    : "border-border-strong/80"
                )}
              >
                <span
                  className={cn(
                    "font-display text-[1.625rem] leading-none @md:text-[2rem] @2xl:text-[2.5rem]",
                    accent ? "text-brand" : "text-foreground"
                  )}
                >
                  {pad(index + 1)}
                </span>
                <span
                  className={cn(
                    "hidden text-[12px] leading-tight font-medium text-foreground @2xl:text-[13px]",
                    dense
                      ? "min-h-[2.5em] @md:line-clamp-2"
                      : "truncate @md:block"
                  )}
                >
                  {step.short}
                </span>
                <span
                  className={cn(
                    "hidden truncate font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted-subtle",
                    dense ? "@2xl:block" : "@lg:block"
                  )}
                >
                  {stageName(step)}
                </span>
              </li>
              {index < steps.length - 1 && (
                <li className="plate-connector relative h-px w-2.5 shrink-0 bg-border-strong @md:w-5 @2xl:w-8">
                  <span className="absolute top-1/2 -right-px size-1.5 -translate-y-1/2 rotate-45 border-t border-r border-border-strong" />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>

      <div
        aria-hidden="true"
        className="flex items-end justify-between gap-4 p-4 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-subtle @md:p-6"
      >
        <span className="shrink-0">{project.category || "Project"}</span>
        <span className="truncate">{config.tech}</span>
      </div>
    </div>
  );
}
