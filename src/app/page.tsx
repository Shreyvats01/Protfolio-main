import type { CSSProperties } from "react";
import Link from "next/link";
import { getGithubPortfolioData } from "@/lib/github";
import { siteConfig } from "@/lib/site-config";
import { splitFirstSentence } from "@/lib/portfolio-helpers";
import { ProjectCard, type ProjectEntry } from "@/components/project-card";
import {
  ButtonArrow,
  Container,
  Eyebrow,
  SectionHeader,
  Tag,
  TextLink,
  buttonStyles,
} from "@/components/primitives";
import { LocalTime } from "@/components/local-time";
import { CopyEmailButton } from "@/components/copy-email-button";
import projectsData from "@/data/projects.json";

const rise = (i: number) => ({ "--rise-i": i }) as CSSProperties;

export default async function HomePage() {
  const githubData = await getGithubPortfolioData(siteConfig.handle);
  const featuredProjects = (projectsData as ProjectEntry[])
    .filter((project) => project.featured)
    .slice(0, 3);
  const [leadProject, ...otherProjects] = featuredProjects;
  const [aboutLead, aboutRest] = splitFirstSentence(siteConfig.aboutPreview);

  return (
    <>
      {/* ------------------------------------------------------------ Hero */}
      <section
        aria-labelledby="hero-heading"
        className="relative isolate -mt-[var(--header-h)] overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-[26rem] -right-[24rem] -z-10 size-[66rem] bg-glow"
        />
        <Container className="pt-[calc(var(--header-h)+3.5rem)] pb-20 sm:pt-[calc(var(--header-h)+6rem)] sm:pb-24 lg:pt-[calc(var(--header-h)+7rem)]">
          <Eyebrow className="rise" as="div">
            <span className="inline-flex items-center gap-3">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-brand"
              />
              {siteConfig.role}
            </span>
          </Eyebrow>

          <h1
            id="hero-heading"
            style={rise(1)}
            className="rise mt-8 max-w-[13.5ch] font-display text-display-2xl font-normal text-foreground sm:mt-10"
          >
            {siteConfig.hero.headline}{" "}
            <em className="text-brand">{siteConfig.hero.emphasis}</em>
          </h1>

          <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-12 lg:items-end lg:gap-12">
            <p
              style={rise(2)}
              className="rise max-w-xl text-lead text-muted-foreground lg:col-span-6"
            >
              {siteConfig.hero.lead}
            </p>
            <div
              style={rise(3)}
              className="rise flex flex-wrap items-center gap-3 lg:col-span-6 lg:justify-end"
            >
              <Link href="/projects" className={buttonStyles({ size: "lg" })}>
                View selected work
                <ButtonArrow />
              </Link>
              <Link
                href="/contact"
                className={buttonStyles({ variant: "secondary", size: "lg" })}
              >
                Get in touch
              </Link>
            </div>
          </div>

          <dl
            style={rise(4)}
            className="rise mt-20 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-border pt-8 sm:mt-24 lg:grid-cols-4"
          >
            {siteConfig.highlights.map((item) => (
              <div key={item.label} className="space-y-2">
                <dt className="font-mono text-eyebrow uppercase text-muted-subtle">
                  {item.label}
                </dt>
                <dd className="text-[15px] text-foreground">{item.value}</dd>
              </div>
            ))}
            <div className="space-y-2">
              <dt className="font-mono text-eyebrow uppercase text-muted-subtle">
                Based in
              </dt>
              <dd className="text-[15px] text-foreground">
                {siteConfig.location}
                <span aria-hidden="true" className="px-1.5 text-muted-subtle">
                  ·
                </span>
                <LocalTime className="text-muted-foreground" />
              </dd>
            </div>
          </dl>
        </Container>
      </section>

      {/* --------------------------------------------------- Selected work */}
      {leadProject && (
        <section
          aria-labelledby="work-heading"
          className="pt-12 pb-24 sm:pt-20 sm:pb-32 lg:pt-24 lg:pb-40"
        >
          <Container>
            <SectionHeader
              index="01"
              eyebrow="Selected work"
              id="work-heading"
              title={
                <>
                  Things I&apos;ve built to understand how systems{" "}
                  <em className="text-brand">work.</em>
                </>
              }
              description="Rust tools, Solana programs, and backend services. Each write-up walks through the architecture and the decisions behind it."
              action={<TextLink href="/projects">View all projects</TextLink>}
            />

            <div className="mt-16 space-y-20 sm:mt-24 lg:space-y-28">
              <div className="reveal">
                <ProjectCard
                  project={leadProject}
                  repoStats={
                    githubData.repoMap[leadProject.repo.toLowerCase()] || null
                  }
                  figure={1}
                  variant="feature"
                />
              </div>

              {otherProjects.length > 0 && (
                <div className="grid gap-20 md:grid-cols-2 md:gap-10 lg:gap-14">
                  {otherProjects.map((project, index) => (
                    <div key={project.id} className="reveal flex">
                      <ProjectCard
                        project={project}
                        repoStats={
                          githubData.repoMap[project.repo.toLowerCase()] || null
                        }
                        figure={index + 2}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Container>
        </section>
      )}

      {/* ---------------------------------------------------- Capabilities */}
      <section
        aria-labelledby="capabilities-heading"
        className="border-t border-border py-24 sm:py-32 lg:py-40"
      >
        <Container>
          <SectionHeader
            index="02"
            eyebrow="Capabilities"
            id="capabilities-heading"
            title={
              <>
                What I <em className="text-brand">work with.</em>
              </>
            }
            description="The languages, runtimes, and tools I use across my projects — from async Rust services to on-chain programs."
          />

          <div className="reveal mt-16 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:mt-20 sm:grid-cols-2 lg:grid-cols-4">
            {siteConfig.skillGroups.map((group, index) => (
              <div
                key={group.title}
                className="flex flex-col gap-8 bg-surface p-7 sm:p-8"
              >
                <span className="font-mono text-eyebrow text-brand tabular-nums">
                  0{index + 1}
                </span>
                <div className="space-y-3">
                  <h3 className="text-lg font-medium tracking-tight text-foreground first-letter:uppercase">
                    {group.title}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-muted-foreground">
                    {group.description}
                  </p>
                </div>
                <ul className="mt-auto flex flex-wrap gap-1.5" aria-label={`${group.title} skills`}>
                  {group.skills.map((skill) => (
                    <li key={skill}>
                      <Tag>{skill}</Tag>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ----------------------------------------------------------- About */}
      <section
        aria-labelledby="about-heading"
        className="border-t border-border py-24 sm:py-32 lg:py-40"
      >
        <Container>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <Eyebrow index="03">About</Eyebrow>
              <h2 id="about-heading" className="sr-only">
                About
              </h2>
            </div>

            <div className="space-y-14 lg:col-span-8">
              <p className="reveal font-display text-display-sm text-foreground sm:text-display-md">
                {aboutLead}{" "}
                {aboutRest && (
                  <span className="text-muted-subtle">{aboutRest}</span>
                )}
              </p>

              <ul className="reveal grid gap-10 border-t border-border pt-10 sm:grid-cols-3 sm:gap-8">
                {siteConfig.workingHabits.map((habit, index) => (
                  <li key={habit.title} className="space-y-3">
                    <span className="font-mono text-eyebrow text-brand tabular-nums">
                      0{index + 1}
                    </span>
                    <h3 className="text-[17px] font-medium tracking-tight text-foreground">
                      {habit.title}
                    </h3>
                    <p className="text-[15px] leading-relaxed text-muted-foreground">
                      {habit.description}
                    </p>
                  </li>
                ))}
              </ul>

              <TextLink href="/about">More about how I work</TextLink>
            </div>
          </div>
        </Container>
      </section>

      {/* --------------------------------------------------------- Contact */}
      <section
        aria-labelledby="contact-heading"
        className="relative isolate overflow-x-clip border-t border-border py-24 sm:py-32 lg:py-40"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-full left-1/2 -z-10 h-[44rem] w-[72rem] -translate-x-1/2 -translate-y-1/2 bg-glow"
        />
        <Container>
          <Eyebrow index="04">Contact</Eyebrow>
          <h2
            id="contact-heading"
            className="reveal mt-8 max-w-[14ch] font-display text-display-xl font-normal text-foreground"
          >
            Have something to discuss?{" "}
            <em className="text-brand">Let&apos;s talk.</em>
          </h2>
          <div className="reveal mt-12 grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
            <p className="max-w-xl text-lead text-muted-foreground lg:col-span-6">
              {siteConfig.contactIntro}
            </p>
            <div className="flex flex-wrap items-center gap-3 lg:col-span-6 lg:justify-end">
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className={buttonStyles({ size: "lg" })}
              >
                Email me
                <ButtonArrow />
              </a>
              <CopyEmailButton
                email={siteConfig.contact.email}
                size="lg"
                variant="secondary"
              />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
