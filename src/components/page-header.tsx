import type { CSSProperties, ReactNode } from "react";
import { Container, Eyebrow } from "@/components/primitives";
import { cn } from "@/lib/utils";

const rise = (i: number) => ({ "--rise-i": i }) as CSSProperties;

/**
 * Editorial page masthead shared by inner pages. Extends under the
 * transparent header so the ambient glow is never clipped.
 */
export function PageHeader({
  eyebrow,
  index,
  title,
  description,
  children,
  size = "xl",
  className,
}: {
  eyebrow: string;
  index?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Long headlines read better one step down the display scale. */
  size?: "xl" | "lg";
  className?: string;
}) {
  return (
    <section
      aria-labelledby="page-heading"
      className={cn(
        "relative isolate -mt-[var(--header-h)] overflow-x-clip",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[28rem] -right-[26rem] -z-10 size-[62rem] bg-glow"
      />
      <Container className="pt-[calc(var(--header-h)+3rem)] pb-14 sm:pt-[calc(var(--header-h)+5rem)] sm:pb-20 lg:pt-[calc(var(--header-h)+6rem)]">
        <Eyebrow index={index} className="rise">
          {eyebrow}
        </Eyebrow>
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
          <h1
            id="page-heading"
            style={rise(1)}
            className={cn(
              "rise font-display font-normal text-foreground lg:col-span-8",
              size === "xl" ? "text-display-xl" : "text-display-lg"
            )}
          >
            {title}
          </h1>
          {description && (
            <div
              style={rise(2)}
              className="rise max-w-md text-[1.0625rem] leading-relaxed text-muted-foreground lg:col-span-4 lg:pb-3"
            >
              {description}
            </div>
          )}
        </div>
        {children && (
          <div style={rise(3)} className="rise">
            {children}
          </div>
        )}
      </Container>
    </section>
  );
}
