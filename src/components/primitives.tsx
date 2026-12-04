import * as React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Layout                                                                    */
/* -------------------------------------------------------------------------- */

const containerSizes = {
  narrow: "max-w-[880px]",
  default: "max-w-[1240px]",
  wide: "max-w-[1440px]",
} as const;

export function Container({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & { size?: keyof typeof containerSizes }) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-5 sm:px-8 lg:px-12",
        containerSizes[size],
        className
      )}
      {...props}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Typography                                                                */
/* -------------------------------------------------------------------------- */

/** Small, tracked, monospaced label — optionally prefixed with an index. */
export function Eyebrow({
  index,
  children,
  className,
  id,
  as: Tag = "p",
}: {
  index?: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
  as?: "p" | "span" | "div" | "h2" | "h3";
}) {
  return (
    <Tag
      id={id}
      className={cn(
        "flex items-center gap-3 font-mono text-eyebrow uppercase text-muted-subtle",
        className
      )}
    >
      {index && (
        <>
          <span className="tabular-nums text-brand">{index}</span>
          <span aria-hidden="true" className="h-px w-8 bg-border-strong" />
        </>
      )}
      <span>{children}</span>
    </Tag>
  );
}

/** Editorial section header: index + label, display title, optional aside. */
export function SectionHeader({
  index,
  eyebrow,
  title,
  description,
  action,
  id,
  className,
}: {
  index?: string;
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-12",
        className
      )}
    >
      <div className="space-y-6 lg:col-span-7">
        <Eyebrow index={index}>{eyebrow}</Eyebrow>
        <h2
          id={id}
          className="font-display text-display-lg font-normal text-foreground"
        >
          {title}
        </h2>
      </div>
      {(description || action) && (
        <div className="space-y-6 lg:col-span-4 lg:col-start-9 lg:pb-2">
          {description && (
            <p className="max-w-md text-[1.0625rem] leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
          {action}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Buttons & links                                                           */
/* -------------------------------------------------------------------------- */

export const buttonStyles = cva(
  "group/btn relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[background-color,color,border-color,box-shadow,transform] duration-300 ease-out-expo active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-lift hover:bg-primary/90",
        secondary:
          "border border-border-strong bg-transparent text-foreground hover:border-foreground/35 hover:bg-surface-2/70",
        ghost: "text-foreground hover:bg-surface-2",
        brand:
          "bg-brand text-brand-foreground shadow-lift hover:bg-brand-strong",
      },
      size: {
        sm: "h-9 px-4 text-[13px]",
        md: "h-11 px-5 text-sm",
        lg: "h-11 px-5 text-sm sm:h-[3.25rem] sm:px-7 sm:text-[15px]",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export type ButtonStyleProps = VariantProps<typeof buttonStyles>;

/** Arrow that nudges forward when its parent button/link is hovered. */
export function ButtonArrow({ external = false }: { external?: boolean }) {
  const Icon = external ? ArrowUpRight : ArrowRight;
  return (
    <Icon
      aria-hidden="true"
      className={cn(
        "size-4 transition-transform duration-300 ease-out-expo",
        external
          ? "group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5"
          : "group-hover/btn:translate-x-0.5"
      )}
    />
  );
}

/** Understated text link with an animated hairline underline and arrow. */
export function TextLink({
  href,
  children,
  external = false,
  className,
  arrow = true,
  ...props
}: {
  href: string;
  children: React.ReactNode;
  external?: boolean;
  className?: string;
  arrow?: boolean;
} & Omit<React.ComponentProps<"a">, "href" | "children" | "className">) {
  const Icon = external ? ArrowUpRight : ArrowRight;
  const content = (
    <>
      <span className="link-underline-group">{children}</span>
      {arrow && (
        <Icon
          aria-hidden="true"
          className={cn(
            "size-3.5 shrink-0 text-muted-subtle transition-[transform,color] duration-300 ease-out-expo group-hover:text-brand",
            external
              ? "group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              : "group-hover:translate-x-0.5"
          )}
        />
      )}
    </>
  );

  const classes = cn(
    "group inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-foreground sm:min-h-0",
    className
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
        {...props}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className={classes} {...props}>
      {content}
    </Link>
  );
}

/** Thin pill used for stack tags. */
export function Tag({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full border border-border bg-surface/60 px-3 font-mono text-[11px] tracking-wide text-muted-foreground",
        className
      )}
    >
      {children}
    </span>
  );
}
