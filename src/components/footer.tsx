import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Container } from "@/components/primitives";
import { LocalTime } from "@/components/local-time";
import { siteConfig } from "@/lib/site-config";

const PAGES = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Activity", href: "/activity" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const ELSEWHERE = [
  { label: "GitHub", href: siteConfig.socials.github },
  { label: "X", href: siteConfig.socials.x },
  { label: "LinkedIn", href: siteConfig.socials.linkedin },
];

function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-mono text-eyebrow uppercase text-muted-subtle">
      {children}
    </h2>
  );
}

export function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-border">
      <Container className="pt-20 pb-10 sm:pt-28">
        <div className="grid gap-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-6 sm:col-span-2 lg:col-span-5">
            <p className="font-display text-display-sm text-foreground">
              Want to talk Rust, Solana, or backend systems?{" "}
              <em className="text-brand">Say hello.</em>
            </p>
            <a
              href={`mailto:${siteConfig.contact.email}`}
              className="link-underline inline-block text-lg text-foreground"
            >
              {siteConfig.contact.email}
            </a>
          </div>

          <nav aria-label="Footer" className="space-y-5 lg:col-span-2 lg:col-start-7">
            <FooterHeading>Pages</FooterHeading>
            <ul className="space-y-1">
              {PAGES.map((page) => (
                <li key={page.href}>
                  <Link
                    href={page.href}
                    className="inline-flex min-h-10 items-center text-[15px] text-muted-foreground transition-colors duration-200 hover:text-foreground sm:min-h-8"
                  >
                    {page.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-5 lg:col-span-2">
            <FooterHeading>Elsewhere</FooterHeading>
            <ul className="space-y-1">
              {ELSEWHERE.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex min-h-10 items-center gap-1 text-[15px] text-muted-foreground transition-colors duration-200 hover:text-foreground sm:min-h-8"
                  >
                    {item.label}
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-3.5 opacity-0 transition-all duration-300 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5 lg:col-span-2">
            <FooterHeading>Based in</FooterHeading>
            <div className="space-y-1 text-[15px] text-muted-foreground">
              <p className="text-foreground">{siteConfig.location}</p>
              <LocalTime />
            </div>
          </div>
        </div>

        <div className="mt-20 flex flex-col gap-4 border-t border-border pt-8 text-[13px] text-muted-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {siteConfig.name}. Set in Instrument
            Serif &amp; Geist.
          </p>
          <a
            href="#top"
            className="group inline-flex min-h-11 items-center gap-2 self-start transition-colors hover:text-foreground sm:min-h-0 sm:self-auto"
          >
            Back to top
            <ArrowUp
              aria-hidden="true"
              className="size-3.5 transition-transform duration-300 ease-out-expo group-hover:-translate-y-0.5"
            />
          </a>
        </div>
      </Container>

      {/* Oversized sign-off wordmark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none overflow-hidden"
      >
        <p className="-mb-[0.18em] text-center font-display text-[clamp(5rem,21vw,19rem)] leading-[0.82] tracking-[-0.03em] text-transparent [background-image:linear-gradient(to_bottom,var(--border-strong),transparent_85%)] bg-clip-text">
          {siteConfig.name}
        </p>
      </div>
    </footer>
  );
}
