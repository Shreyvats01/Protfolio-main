import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { splitFirstSentence } from "@/lib/portfolio-helpers";
import { PageHeader } from "@/components/page-header";
import {
  Container,
  Eyebrow,
  SectionHeader,
  Tag,
  TextLink,
} from "@/components/primitives";
import { LocalTime } from "@/components/local-time";

export const metadata: Metadata = {
  title: "About",
  description:
    "About Shrey Vats — technical interests in Rust, backend systems, and Solana.",
  alternates: {
    canonical: "/about",
  },
};

const pad = (n: number) => String(n).padStart(2, "0");

export default function AboutPage() {
  const [intro, ...paragraphs] = siteConfig.aboutBio;
  const [introLead, introRest] = splitFirstSentence(intro);

  const profile = [
    { label: "Name", value: siteConfig.name },
    { label: "Role", value: siteConfig.role },
    {
      label: "Based in",
      value: (
        <>
          {siteConfig.location}{" "}
          <span className="text-muted-subtle">
            · <LocalTime />
          </span>
        </>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="About"
        size="lg"
        title={
          <>
            {siteConfig.aboutHeadline.lead}{" "}
            <em className="text-brand">{siteConfig.aboutHeadline.emphasis}</em>
          </>
        }
        description={
          <dl className="border-t border-border">
            {profile.map((item) => (
              <div
                key={item.label}
                className="flex items-baseline justify-between gap-6 border-b border-border py-3.5"
              >
                <dt className="shrink-0 font-mono text-eyebrow uppercase text-muted-subtle">
                  {item.label}
                </dt>
                <dd className="text-right text-[15px] text-foreground">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        }
      />

      {/* ----------------------------------------------------- Background */}
      <section
        aria-labelledby="background-heading"
        className="border-t border-border py-20 sm:py-28 lg:py-32"
      >
        <Container>
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <Eyebrow as="h2" id="background-heading" index="01">
                Background
              </Eyebrow>
            </div>
            <div className="space-y-8 lg:col-span-7 lg:col-start-6">
              <p className="text-[1.25rem] leading-[1.6] tracking-[-0.01em] text-muted-foreground sm:text-[1.4375rem] sm:leading-[1.55]">
                <span className="text-foreground">{introLead}</span>
                {introRest && <> {introRest}</>}
              </p>
              {paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="max-w-[62ch] text-body leading-relaxed text-muted-foreground"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </Container>
      </section>

      {/* --------------------------------------------------- Capabilities */}
      <section
        aria-labelledby="capabilities-heading"
        className="border-t border-border py-20 sm:py-28 lg:py-32"
      >
        <Container>
          <SectionHeader
            index="02"
            eyebrow="Capabilities"
            id="capabilities-heading"
            title={
              <>
                Technical <em className="text-brand">capabilities.</em>
              </>
            }
            description="Tools and languages I use across my projects."
          />

          <ul className="mt-14 border-t border-border sm:mt-20">
            {siteConfig.skillGroups.map((group, index) => (
              <li
                key={group.title}
                className="reveal grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 gap-y-6 border-b border-border py-9 sm:grid-cols-[3rem_minmax(0,1fr)] sm:py-11 lg:grid-cols-[3rem_minmax(0,6fr)_minmax(0,6fr)] lg:gap-x-12"
              >
                <span className="pt-3 font-mono text-eyebrow text-brand tabular-nums">
                  {pad(index + 1)}
                </span>
                <div className="space-y-3">
                  <h3 className="font-display text-[1.75rem] leading-[1.1] font-normal text-foreground first-letter:uppercase sm:text-[2rem]">
                    {group.title}
                  </h3>
                  <p className="max-w-md text-body leading-relaxed text-muted-foreground">
                    {group.description}
                  </p>
                </div>
                <ul
                  aria-label={`${group.title} skills`}
                  className="col-start-2 flex flex-wrap content-start gap-1.5 lg:col-start-3 lg:row-start-1 lg:justify-end lg:pt-3"
                >
                  {group.skills.map((skill) => (
                    <li key={skill}>
                      <Tag>{skill}</Tag>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* ------------------------------------------------------- Approach */}
      <section
        aria-labelledby="habits-heading"
        className="border-t border-border py-20 sm:py-28 lg:py-32"
      >
        <Container>
          <SectionHeader
            index="03"
            eyebrow="Approach"
            id="habits-heading"
            title={
              <>
                How I <em className="text-brand">work.</em>
              </>
            }
            description="What I focus on when learning and building software."
          />

          <ol className="reveal mt-14 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:mt-20 md:grid-cols-3">
            {siteConfig.workingHabits.map((habit, index) => (
              <li
                key={habit.title}
                className="flex flex-col gap-10 bg-surface p-7 sm:p-9"
              >
                <span
                  aria-hidden="true"
                  className="font-display text-[3rem] leading-[0.85] text-brand tabular-nums"
                >
                  {pad(index + 1)}
                </span>
                <div className="space-y-3">
                  <h3 className="text-lg font-medium tracking-tight text-foreground">
                    {habit.title}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-muted-foreground">
                    {habit.description}
                  </p>
                </div>
                <TextLink
                  href={`/projects/${habit.projectSlug}`}
                  className="mt-auto self-start"
                >
                  See {habit.projectLabel}
                </TextLink>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* ----------------------------------------------------------- Next */}
      <nav aria-label="Next page" className="border-t border-border">
        <Container>
          <Link
            href="/projects"
            className="group flex items-end justify-between gap-8 py-16 sm:py-24"
          >
            <span className="block space-y-5">
              <Eyebrow as="span">Next</Eyebrow>
              <span className="block font-display text-display-lg text-foreground transition-colors duration-300 group-hover:text-brand">
                Selected <em>work.</em>
              </span>
            </span>
            <span
              aria-hidden="true"
              className="mb-2 inline-flex size-14 shrink-0 items-center justify-center rounded-full border border-border-strong text-foreground transition-[background-color,border-color,color] duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground sm:size-20"
            >
              <ArrowRight className="size-5 transition-transform duration-300 ease-out-expo group-hover:translate-x-0.5 sm:size-6" />
            </span>
          </Link>
        </Container>
      </nav>
    </>
  );
}
