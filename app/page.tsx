import Link from "next/link";
import Image from "next/image";
import { getAllPosts } from "@/lib/posts";
import { getAllCourses } from "@/lib/courses";
import { site } from "@/lib/site";
import { profile } from "@/lib/profile";
import { isLearnDiscoverable } from "@/lib/learn-visibility";
import { PostList } from "@/components/post-list";
import { GuideCard } from "@/components/guide-card";
import { TechBadge } from "@/components/tech-badge";
import { JsonLd } from "@/components/json-ld";
import {
  graph,
  portfolioItemListSchema,
  profilePageSchema,
} from "@/lib/structured-data";

type TechLogo = { src?: string; slug?: string; color?: string; fallback: string };

const techLogos = {
  React: { slug: "react", color: "61DAFB", fallback: "R" },
  "Next.js": { slug: "nextdotjs", color: "111111", fallback: "N" },
  TypeScript: { slug: "typescript", color: "3178C6", fallback: "TS" },
  Vue: { slug: "vuedotjs", color: "4FC08D", fallback: "V" },
  "Redux Toolkit": { slug: "redux", color: "764ABC", fallback: "RT" },
  "Tailwind CSS": { slug: "tailwindcss", color: "06B6D4", fallback: "TW" },
  "Node.js": { slug: "nodedotjs", color: "5FA04E", fallback: "JS" },
  Express: { slug: "express", color: "111111", fallback: "EX" },
  FastAPI: { slug: "fastapi", color: "009688", fallback: "FA" },
  "Java / Spring Boot": { slug: "springboot", color: "6DB33F", fallback: "SB" },
  "REST APIs": { fallback: "API" },
  PostgreSQL: { slug: "postgresql", color: "4169E1", fallback: "PG" },
  MongoDB: { slug: "mongodb", color: "47A248", fallback: "DB" },
  MySQL: { slug: "mysql", color: "4479A1", fallback: "SQL" },
  Redis: { slug: "redis", color: "FF4438", fallback: "R" },
  Prisma: { slug: "prisma", color: "2D3748", fallback: "P" },
  "GPT-4": {
    src: "https://upload.wikimedia.org/wikipedia/commons/4/4d/OpenAI_Logo.svg",
    fallback: "AI",
  },
  Claude: { slug: "anthropic", color: "191919", fallback: "C" },
  Gemini: { slug: "googlegemini", color: "8E75B2", fallback: "G" },
  LangChain: { slug: "langchain", color: "1C3C3C", fallback: "LC" },
  RAG: { fallback: "RAG" },
  "Fine-tuning": { fallback: "FT" },
  AWS: {
    src: "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/amazonwebservices/amazonwebservices-original-wordmark.svg",
    fallback: "AWS",
  },
  Docker: { slug: "docker", color: "2496ED", fallback: "D" },
  Nginx: { slug: "nginx", color: "009639", fallback: "NX" },
  "GitHub Actions": { slug: "githubactions", color: "2088FF", fallback: "GA" },
  "CI/CD": { fallback: "CI" },
} satisfies Record<string, TechLogo>;

const companyLogos = {
  "Zendev Studios Pvt Ltd": {
    src: "/zendev.webp",
    alt: "Zendev Studios logo",
    frameClassName: "h-20 w-36 bg-black p-3",
    imageClassName: "h-full w-auto object-contain",
  },
  "Enfusionize AI": {
    src: "/enfusionize.gif",
    alt: "Enfusionize AI logo",
    frameClassName: "h-20 w-36 bg-black px-3",
    imageClassName: "h-auto w-full object-contain",
  },
  "enfusionize\u2122 | AI Launch and Revenue Systems": {
    src: "/enfusionize.gif",
    alt: "enfusionize AI Launch and Revenue Systems logo",
    frameClassName: "h-20 w-36 bg-black px-3",
    imageClassName: "h-auto w-full object-contain",
  },
} satisfies Record<
  string,
  { src: string; alt: string; frameClassName: string; imageClassName: string }
>;

function initials(name: string) {
  return name
    .split(/[\s./+-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function CompanyLogo({ company }: { company: string }) {
  const logo = companyLogos[company as keyof typeof companyLogos];

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-lg border border-line shadow-[0_1px_0_rgba(31,30,27,0.08)] ${
        logo?.frameClassName ?? "h-20 w-20 bg-paper"
      }`}
    >
      {logo ? (
        <Image
          src={logo.src}
          alt={logo.alt}
          width={176}
          height={80}
          className={logo.imageClassName}
          unoptimized={logo.src.endsWith(".gif")}
        />
      ) : (
        <span className="font-display text-base font-semibold text-faint">
          {initials(company)}
        </span>
      )}
    </div>
  );
}

function ComsatsLogo() {
  return (
    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-line bg-white p-1 shadow-[0_1px_0_rgba(31,30,27,0.08)]">
      <Image
        src="/comsats.jpeg"
        alt="COMSATS University Islamabad logo"
        width={80}
        height={80}
        className="h-full w-full rounded-full object-cover"
      />
    </div>
  );
}

export default function HomePage() {
  const posts = getAllPosts();
  const latest = posts.slice(0, 4);
  const courses = isLearnDiscoverable() ? getAllCourses() : [];

  return (
    <>
      <JsonLd data={graph(profilePageSchema("/"), portfolioItemListSchema())} />
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
      {/* Hero */}
      <section className="grid items-center gap-10 border-b border-line py-12 sm:py-16 lg:grid-cols-[1.55fr_1fr] lg:gap-14 lg:py-20">
        <div className="order-1 mx-auto w-full max-w-[240px] sm:max-w-[260px] lg:order-2 lg:max-w-none">
          <div className="portrait aspect-[4/5] rounded-2xl">
            <Image
              src="/deepak-kumar.jpg"
              alt={`Portrait of ${site.name}`}
              fill
              priority
              sizes="(min-width: 1024px) 360px, 260px"
            />
          </div>
        </div>

        <div className="order-2 lg:order-1">
          {profile.availableForWork && (
            <p className="label mb-6 inline-flex items-center gap-2.5">
              <span
                aria-hidden
                className="h-2 w-2 rounded-full bg-accent ring-4 ring-accent/15"
              />
              Available for select work
            </p>
          )}

          <h1 className="font-display text-[2.7rem] font-medium leading-[1.02] tracking-tight sm:text-[3.5rem]">
            {site.name}
          </h1>
          <p className="label mt-3 text-[0.78rem]">
            {profile.role} · {profile.focus}
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            Also known as{" "}
            <span className="text-ink">Deepak Khatri</span>, from Pakistan, with
            a CS background from{" "}
            <span className="text-ink">COMSATS University Islamabad</span>.
          </p>

          <div className="mt-6 space-y-4 font-serif text-lg leading-relaxed text-muted">
            {profile.intro.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link
              href="#work"
              className="group inline-flex items-center gap-2 font-display text-lg text-ink"
            >
              <span className="border-b border-accent pb-0.5">See my work</span>
              <span
                aria-hidden
                className="text-accent transition-transform duration-200 group-hover:translate-y-0.5"
              >
                ↓
              </span>
            </Link>
            <Link
              href="/agent.md"
              rel="alternate"
              type="text/markdown"
              aria-label="Are you agent? Open the agent-readable Markdown profile."
              className="inline-flex items-center justify-center rounded-md border border-line-strong bg-paper px-3.5 py-2 font-display text-sm text-ink transition-colors hover:border-accent hover:text-accent"
            >
              Are you agent?
            </Link>
            <a
              href={`https://github.com/${site.author.github}`}
              className="link text-muted"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <a href={profile.resumeUrl} className="link text-muted">
              Resume
            </a>
            <a href={`mailto:${site.author.email}`} className="link text-muted">
              Email
            </a>
          </div>
        </div>
      </section>

      {/* Stack */}
      <section className="border-b border-line py-12 sm:py-16">
        <h2 className="label mb-8">What I work with</h2>
        <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {profile.skills.map((group) => (
            <div key={group.group}>
              <dt className="mb-3 font-display text-lg text-ink">
                {group.group}
              </dt>
              <dd className="flex flex-wrap gap-2">
                {group.items.map((item) => {
                  const logo: TechLogo | undefined =
                    techLogos[item as keyof typeof techLogos];

                  return (
                    <TechBadge
                      key={item}
                      name={item}
                      src={logo?.src}
                      slug={logo?.slug}
                      color={logo?.color}
                      fallback={logo?.fallback ?? initials(item)}
                    />
                  );
                })}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Selected work */}
      <section id="work" className="scroll-mt-20 border-b border-line py-12 sm:py-16">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="label">Selected work</h2>
          <span className="label text-faint">{profile.current}</span>
        </div>
        <ul className="border-t border-line">
          {profile.projects.map((project) => {
            const body = (
              <div className="space-y-2.5 py-7">
                <div className="flex items-baseline gap-2.5">
                  <h3 className="font-display text-xl font-medium text-ink transition-colors group-hover:text-accent">
                    {project.name}
                  </h3>
                  <span className="label text-faint">{project.kind}</span>
                  {project.url && (
                    <span
                      aria-hidden
                      className="text-accent opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      ↗
                    </span>
                  )}
                </div>
                <p className="max-w-2xl leading-relaxed text-muted">
                  {project.description}
                </p>
                <p className="label pt-1 text-faint">
                  {project.stack.join("  ·  ")}
                </p>
              </div>
            );
            return (
              <li key={project.name} className="border-b border-line">
                {project.url ? (
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block"
                  >
                    {body}
                  </a>
                ) : (
                  <div className="group">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Experience */}
      <section className="border-b border-line py-12 sm:py-16">
        <div className="mb-9 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="label">Experience</h2>
            <p className="mt-3 max-w-2xl font-display text-2xl font-medium leading-tight text-ink">
              Product engineering across SaaS, AI workflows, and production
              systems.
            </p>
          </div>
          <p className="label text-faint">{profile.yearsExperience}</p>
        </div>
        <div className="divide-y divide-line border-y border-line">
          {profile.experience.map((job) => (
            <article
              key={job.company}
              className="grid gap-6 py-8 sm:grid-cols-[10rem_1fr] sm:gap-10"
            >
              <div className="flex items-start justify-between gap-4 sm:block">
                <CompanyLogo company={job.company} />
                <div className="mt-1 text-right sm:mt-4 sm:text-left">
                  <p className="label text-faint">{job.employmentType}</p>
                  <p className="label mt-1 text-faint">{job.duration}</p>
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                  <div>
                    <h3 className="font-display text-2xl font-medium leading-tight text-ink">
                      {job.company}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-muted">
                      {job.employmentType} / {job.duration}
                    </p>
                    {"location" in job && job.location && (
                      <p className="mt-1 text-sm text-faint">{job.location}</p>
                    )}
                  </div>
                  <p className="label text-faint">{job.period}</p>
                </div>

                <div className="mt-6 space-y-8">
                  {job.roles.map((role) => (
                    <section
                      key={`${job.company}-${role.role}`}
                      className="border-l border-line pl-5"
                    >
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                        <h4 className="font-display text-xl font-medium leading-tight text-ink">
                          {role.role}
                        </h4>
                        <p className="label text-faint">
                          {role.period} / {role.duration}
                        </p>
                      </div>
                      <ul className="mt-4 grid gap-2 text-sm leading-6 text-muted lg:grid-cols-2">
                        {role.bullets.map((bullet) => (
                          <li key={bullet} className="flex gap-2">
                            <span
                              aria-hidden
                              className="mt-[0.62rem] h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </div>
            </article>
          ))}
          <article className="grid gap-6 py-8 sm:grid-cols-[10rem_1fr] sm:gap-10">
            <div className="flex items-start justify-between gap-4 sm:block">
              <ComsatsLogo />
              <p className="label mt-1 text-right text-faint sm:mt-4 sm:text-left">
                {profile.education.period}
              </p>
            </div>
            <div className="min-w-0 pt-0.5">
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-2xl font-medium leading-tight text-ink">
                  {profile.education.degree}
                </h3>
                <p className="text-base font-medium text-muted">
                  {profile.education.school}
                </p>
              </div>
              <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted">
                Computer Science foundation from COMSATS University Islamabad,
                with the portfolio work focused on full-stack systems, AI
                products, and production engineering.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* Guides */}
      {courses.length > 0 && (
        <section className="border-b border-line py-12 sm:py-16">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="label">Guides</h2>
            <Link
              href="/learn"
              className="label transition-colors hover:text-ink"
            >
              All guides →
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {courses.slice(0, 2).map((course) => (
              <GuideCard
                key={course.slug}
                course={course}
                headingLevel="h3"
                compact
              />
            ))}
          </div>
        </section>
      )}

      {/* Latest writing */}
      <section className="py-12 sm:py-16">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="label">Latest writing</h2>
          {posts.length > latest.length && (
            <Link
              href="/writing"
              className="label transition-colors hover:text-ink"
            >
              All writing →
            </Link>
          )}
        </div>
        {latest.length > 0 ? (
          <PostList posts={latest} />
        ) : (
          <p className="border-t border-line py-10 text-muted">
            The first essays are being written. Check back soon.
          </p>
        )}
      </section>
      </div>
    </>
  );
}
