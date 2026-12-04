"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const THEME_STORAGE_KEY = "theme";
const THEME_CHANGE_EVENT = "portfolio-theme-change";

type Theme = "light" | "dark";

function currentTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function applyTheme(nextTheme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", nextTheme === "dark");
  root.style.colorScheme = nextTheme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch {
    // Ignore storage write errors (e.g. private browsing)
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

/**
 * Switches theme. When the View Transitions API is available (and motion is
 * allowed), the new theme is revealed as a circle expanding from `origin`.
 */
export function setPortfolioTheme(
  nextTheme: Theme,
  origin?: { x: number; y: number }
) {
  if (typeof document === "undefined") return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (!document.startViewTransition || reduceMotion) {
    applyTheme(nextTheme);
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 0;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const transition = document.startViewTransition(() => applyTheme(nextTheme));

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 650,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    })
    .catch(() => {
      // Transition was skipped; the theme has still been applied.
    });
}

export function togglePortfolioTheme(origin?: { x: number; y: number }) {
  setPortfolioTheme(currentTheme() === "dark" ? "light" : "dark", origin);
}

export function ThemeToggle({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        togglePortfolioTheme({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        });
      }}
      aria-label="Toggle color theme"
      title="Toggle color theme"
      className={cn(
        "group relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface/70 text-muted-foreground transition-[color,border-color,background-color,transform] duration-300 ease-out-expo hover:border-border-strong hover:text-foreground active:scale-95 md:size-9",
        className
      )}
    >
      <Sun
        aria-hidden="true"
        className="hidden size-4 transition-transform duration-500 ease-out-expo group-hover:rotate-45 dark:block"
      />
      <Moon
        aria-hidden="true"
        className="size-4 transition-transform duration-500 ease-out-expo group-hover:-rotate-12 dark:hidden"
      />
    </button>
  );
}
