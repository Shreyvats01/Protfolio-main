"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { CommandPalette } from "@/components/command-palette";
import { ThemeToggle } from "@/components/theme-toggle";
import { Container } from "@/components/primitives";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Activity", href: "/activity" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const SOCIAL_LINKS = [
  { label: "GitHub", href: siteConfig.socials.github },
  { label: "X", href: siteConfig.socials.x },
  { label: "LinkedIn", href: siteConfig.socials.linkedin },
];

function subscribeScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

const getScrolled = () => window.scrollY > 8;
const getServerScrolled = () => false;

export function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const scrolled = useSyncExternalStore(
    subscribeScroll,
    getScrolled,
    getServerScrolled
  );
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // Close on Escape and return focus to the toggle.
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  // Lock page scroll while the mobile menu is open.
  useEffect(() => {
    const root = document.documentElement;
    root.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      root.style.overflow = "";
    };
  }, [menuOpen]);

  const solid = scrolled || menuOpen;

  return (
    <>
      <header
        id="top"
        className={cn(
          "sticky top-0 z-50 w-full border-b transition-[background-color,border-color,backdrop-filter] duration-500 ease-out-quart",
          solid
            ? "border-border/80 bg-background/80 backdrop-blur-xl backdrop-saturate-150"
            : "border-transparent bg-transparent"
        )}
      >
        <Container className="flex h-[var(--header-h)] items-center justify-between gap-6">
          {/* Wordmark */}
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            aria-label={`${siteConfig.name} — home`}
            className="group relative inline-flex shrink-0 items-baseline rounded-sm font-display text-[1.625rem] leading-none tracking-[-0.01em] text-foreground"
          >
            <span>{siteConfig.name}</span>
            <span className="text-brand transition-transform duration-500 ease-out-expo group-hover:translate-x-0.5">
              .
            </span>
          </Link>

          {/* Primary navigation — segmented control */}
          <nav
            aria-label="Primary navigation"
            className="absolute left-1/2 hidden -translate-x-1/2 md:block"
          >
            <ul className="flex items-center gap-0.5 rounded-full border border-border bg-surface/70 p-1 shadow-soft backdrop-blur-md">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href} className="relative">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative z-10 inline-flex h-8 items-center rounded-full px-4 text-[13.5px] transition-colors duration-300",
                        active
                          ? "text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {item.label}
                    </Link>
                    {active && (
                      <motion.span
                        layoutId="header-active-pill"
                        aria-hidden="true"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 380, damping: 32 }
                        }
                        className="absolute inset-0 rounded-full bg-primary shadow-soft"
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <CommandPalette />
            <ThemeToggle />
            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="relative inline-flex size-11 items-center justify-center rounded-full border border-border bg-surface/70 text-foreground transition-[border-color,transform] duration-300 ease-out-expo hover:border-border-strong active:scale-95 md:hidden"
            >
              <span aria-hidden="true" className="relative block h-3 w-4">
                <span
                  className={cn(
                    "absolute left-0 h-px w-4 bg-current transition-all duration-500 ease-out-expo",
                    menuOpen ? "top-1.5 rotate-45" : "top-0.5"
                  )}
                />
                <span
                  className={cn(
                    "absolute left-0 h-px w-4 bg-current transition-all duration-500 ease-out-expo",
                    menuOpen ? "top-1.5 -rotate-45" : "top-2.5"
                  )}
                />
              </span>
            </button>
          </div>
        </Container>
      </header>

      {/* Mobile navigation overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
            className="fixed inset-x-0 top-[var(--header-h)] bottom-0 z-40 overflow-y-auto bg-background md:hidden"
          >
            <Container className="flex min-h-full flex-col justify-between gap-12 pt-8 pb-10">
              <nav aria-label="Mobile navigation">
                <ul className="divide-y divide-border border-y border-border">
                  {NAV_ITEMS.map((item, index) => {
                    const active = isActive(item.href);
                    return (
                      <motion.li
                        key={item.href}
                        initial={
                          prefersReducedMotion ? false : { opacity: 0, y: 16 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.6,
                          delay: prefersReducedMotion ? 0 : 0.05 + index * 0.05,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      >
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setMenuOpen(false)}
                          className="group flex items-baseline justify-between gap-4 py-4"
                        >
                          <span
                            className={cn(
                              "font-display text-[2.75rem] leading-none tracking-[-0.02em] transition-colors",
                              active ? "text-foreground" : "text-muted-foreground"
                            )}
                          >
                            {active ? <em>{item.label}</em> : item.label}
                          </span>
                          <span
                            className={cn(
                              "font-mono text-eyebrow tabular-nums",
                              active ? "text-brand" : "text-muted-subtle"
                            )}
                          >
                            0{index + 1}
                          </span>
                        </Link>
                      </motion.li>
                    );
                  })}
                </ul>
              </nav>

              <div className="space-y-6">
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="block font-display text-2xl text-foreground"
                >
                  {siteConfig.contact.email}
                </a>
                <ul className="flex flex-wrap gap-x-6 gap-y-2">
                  {SOCIAL_LINKS.map((social) => (
                    <li key={social.label}>
                      <a
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                      >
                        {social.label}
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </Container>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
