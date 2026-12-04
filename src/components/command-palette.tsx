"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import {
  Activity,
  ArrowUpRight,
  Check,
  Copy,
  FolderGit2,
  Home,
  Layers,
  Mail,
  Search,
  SunMoon,
  User,
} from "lucide-react";
import { GithubIcon, LinkedinIcon, XIcon } from "@/components/icons";
import { togglePortfolioTheme } from "@/components/theme-toggle";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import projectsData from "@/data/projects.json";

const emptySubscribe = () => () => {};

export function CommandPalette({
  triggerClassName,
}: {
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const isMac = useSyncExternalStore(
    emptySubscribe,
    () =>
      /Mac|iPhone|iPod|iPad/i.test(
        navigator.platform || navigator.userAgent || ""
      ),
    () => true
  );

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const goToRoute = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  const openExternal = (url: string) => {
    setOpen(false);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.contact.email);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 600);
    } catch {
      window.location.href = `mailto:${siteConfig.contact.email}`;
      setOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search pages and projects"
        className={cn(
          "group inline-flex size-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-border bg-surface/70 text-[13px] text-muted-foreground transition-[color,border-color,background-color,transform] duration-300 ease-out-expo hover:border-border-strong hover:text-foreground active:scale-95 md:size-9 lg:w-auto lg:pr-1.5 lg:pl-3.5",
          triggerClassName
        )}
      >
        <Search className="size-4 lg:size-3.5" aria-hidden="true" />
        <span className="hidden lg:inline">Search</span>
        <kbd className="pointer-events-none hidden h-6 items-center rounded-full border border-border bg-background px-2 font-mono text-[10px] text-muted-subtle lg:inline-flex">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Navigate Portfolio"
        description="Jump to pages, project details, or toggle theme"
      >
        <CommandInput placeholder="Search pages, projects, or actions…" />
        <CommandList>
          <CommandEmpty>No matching pages or projects.</CommandEmpty>

          <CommandGroup heading="Pages">
            <CommandItem onSelect={() => goToRoute("/")}>
              <Home />
              <span>Home</span>
              <CommandShortcut>/</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => goToRoute("/projects")}>
              <Layers />
              <span>Projects</span>
              <CommandShortcut>/projects</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => goToRoute("/about")}>
              <User />
              <span>About</span>
              <CommandShortcut>/about</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => goToRoute("/activity")}>
              <Activity />
              <span>GitHub Activity</span>
              <CommandShortcut>/activity</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => goToRoute("/contact")}>
              <Mail />
              <span>Contact</span>
              <CommandShortcut>/contact</CommandShortcut>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                togglePortfolioTheme();
              }}
            >
              <SunMoon />
              <span>Toggle light / dark theme</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Projects">
            {projectsData.map((project) => (
              <CommandItem
                key={project.id}
                onSelect={() => goToRoute(`/projects/${project.id}`)}
              >
                <FolderGit2 className="text-muted-subtle" />
                <span>{project.title}</span>
                <CommandShortcut className="hidden sm:inline">
                  {project.category}
                </CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Contact & profiles">
            <CommandItem onSelect={handleCopyEmail}>
              {copied ? <Check className="text-brand" /> : <Copy />}
              <span className="truncate">
                {copied
                  ? `Copied ${siteConfig.contact.email}`
                  : `Copy email (${siteConfig.contact.email})`}
              </span>
            </CommandItem>
            <CommandItem onSelect={() => openExternal(siteConfig.socials.github)}>
              <GithubIcon />
              <span>GitHub (@{siteConfig.handle})</span>
              <ArrowUpRight className="ml-auto size-3.5 text-muted-subtle" />
            </CommandItem>
            <CommandItem onSelect={() => openExternal(siteConfig.socials.x)}>
              <XIcon />
              <span>X (@{siteConfig.handle})</span>
              <ArrowUpRight className="ml-auto size-3.5 text-muted-subtle" />
            </CommandItem>
            <CommandItem
              onSelect={() => openExternal(siteConfig.socials.linkedin)}
            >
              <LinkedinIcon />
              <span>LinkedIn ({siteConfig.handle})</span>
              <ArrowUpRight className="ml-auto size-3.5 text-muted-subtle" />
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
