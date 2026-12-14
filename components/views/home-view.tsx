import Image from "next/image";
import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { getAllPosts } from "@/lib/posts";
import { getAllCourses } from "@/lib/courses";
import { site } from "@/lib/site";
import type { Education, Project } from "@/lib/profile";
import { formatDuration, formatPeriod } from "@/lib/format";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getProfile } from "@/lib/i18n/profile";
import { PostList } from "@/components/post-list";
import { GuideCard } from "@/components/guide-card";
import { GermanFlag } from "@/components/german-flag";
import { JsonLd } from "@/components/json-ld";
import { HeroFrame, ViewSwitch } from "@/components/folio/hero-frame";
import { SiegenSky, SkyCaption } from "@/components/folio/siegen-sky";
import { DotPortrait } from "@/components/folio/dot-portrait";
import { Instrument } from "@/components/folio/instrument";
import { PathGraph } from "@/components/folio/path-graph";
import { TerminalVisual } from "@/components/folio/visuals/terminal-visual";
import { WorkflowVisual } from "@/components/folio/visuals/workflow-visual";
import { RagVisual } from "@/components/folio/visuals/rag-visual";
import {
  graph,
  portfolioItemListSchema,
  profilePageSchema,
} from "@/lib/structured-data";

/** Cut out of the photo at its own left edge, so it stands at the left of the
 *  screen and nowhere else. */
const PORTRAIT = "/photos/deepak-blue-hour.webp";

/* ── Small pieces ─────────────────────────────────────────────────────────── */

function SectionHead({
  title,
  aside,
  id,
}: {
  title: string;
  aside?: ReactNode;
  id: string;
}) {
  return (
    <header className="folio-head f-reveal">
      <h2 id={id} className="folio-head__title">
        {title}
      </h2>
      {aside}
    </header>
  );
}

/** "a, b and c", the way each language writes it. */
const inWords = (items: string[], locale: Locale) =>
  new Intl.ListFormat(locale === "de" ? "de" : "en-GB", {
    style: "long",
    type: "conjunction",
  }).format(items);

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
  "enfusionize™ | AI Launch and Revenue Systems": {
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

/** The university's wordmark is wide, so it sits in the company-logo frame. */
function SiegenLogo() {
  return (
    <div className="flex h-20 w-36 shrink-0 items-center justify-center rounded-lg border border-line bg-white px-3 shadow-[0_1px_0_rgba(31,30,27,0.08)]">
      <Image
        src="/university-siegen-logo.png"
        alt="Universität Siegen logo"
        width={708}
        height={282}
        className="h-auto w-full object-contain"
      />
    </div>
  );
}

const schoolMarks: Record<string, () => React.ReactElement> = {
  "comsats-bs": ComsatsLogo,
  "siegen-msc": SiegenLogo,
};

function EducationEntry({
  entry,
  locale,
}: {
  entry: Education;
  locale: Locale;
}) {
  const t = getDictionary(locale).home;
  const Mark = schoolMarks[entry.id];
  const running = entry.end === null;
  // Show the school's own name beside the English one ("University of
  // Siegen" next to "Universität Siegen"); in German they are the same.
  const localName =
    entry.localName && entry.localName !== entry.school
      ? entry.localName
      : null;

  return (
    <article className="grid gap-6 py-8 sm:grid-cols-[10rem_1fr] sm:gap-10">
      <div className="flex items-start justify-between gap-4 sm:block">
        {Mark ? (
          <Mark />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-line bg-paper font-display text-base font-semibold text-faint">
            {initials(entry.school)}
          </div>
        )}
        <div className="mt-1 text-right sm:mt-4 sm:text-left">
          <p className="label text-faint">
            {formatPeriod(entry.start, entry.end, locale)}
          </p>
          {running && entry.expectedEnd && (
            <p className="label mt-1 text-faint">
              {t.expected} {entry.expectedEnd}
            </p>
          )}
        </div>
      </div>

      <div className="min-w-0 pt-0.5">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h3 className="font-display text-2xl font-medium leading-tight text-ink">
              {entry.degree}
            </h3>
            {running && (
              <span className="label inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/60 px-2.5 py-1 text-[0.6rem] text-ink">
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 rounded-full bg-accent"
                />
                {t.current}
              </span>
            )}
          </div>
          <p className="text-base font-medium text-muted">
            {entry.url ? (
              <a
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className="link"
              >
                {entry.school}
              </a>
            ) : (
              entry.school
            )}
            {localName && (
              <span lang="de" className="text-faint">
                {" "}
                · {localName}
              </span>
            )}
          </p>
          <p className="mt-0.5 inline-flex items-center gap-2 text-sm text-faint">
            {entry.countryCode === "DE" && <GermanFlag className="w-4" />}
            {entry.location}
          </p>
        </div>

        {(entry.specialization || entry.department) && (
          <div className="mt-5 space-y-1.5 border-l border-line pl-5">
            {entry.specialization && (
              <p className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
                <span className="label shrink-0 text-faint">
                  {t.specialization}
                </span>
                <span className="font-display text-lg font-medium leading-snug text-ink">
                  {entry.specialization}
                </span>
              </p>
            )}
            {entry.department && (
              <p className="text-sm text-muted">{entry.department}</p>
            )}
          </div>
        )}

        <p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted">
          {entry.summary}
        </p>

        {entry.focus && entry.focus.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {entry.focus.map((topic) => (
              <li
                key={topic}
                className="rounded-full border border-line bg-paper px-3 py-1 text-[0.8rem] text-muted"
              >
                {topic}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

/** The also-known-as line: aliases and places, for people and for search. */
function Identity({ locale }: { locale: Locale }) {
  const ink = (text: string) => <span className="text-ink">{text}</span>;
  if (locale === "de") {
    return (
      <>
        Auch bekannt als {ink("Deepak Khatri")}. Wohnhaft in {ink("Siegen")},
        M.Sc. Computer Science an der {ink("Universität Siegen")}. Ursprünglich
        aus Pakistan, Bachelor in Informatik an der{" "}
        {ink("COMSATS University Islamabad")}.
      </>
    );
  }
  return (
    <>
      Also known as {ink("Deepak Khatri")}. Based in {ink("Siegen, Germany")},
      M.Sc. Computer Science at the {ink("University of Siegen")}. Originally
      from Pakistan, with a BS in Computer Science from{" "}
      {ink("COMSATS University Islamabad")}.
    </>
  );
}

const logos: Record<string, { src: string; tile: string; unoptimized?: boolean }> = {
  "Zendev Studios Pvt Ltd": { src: "/zendev.webp", tile: "bg-black p-2" },
  "enfusionize™ | AI Launch and Revenue Systems": {
    src: "/enfusionize.gif",
    tile: "bg-black px-1",
    unoptimized: true,
  },
};

function Logo({ id, alt }: { id: string; alt: string }) {
  const logo = logos[id];
  if (!logo) return null;
  return (
    <div
      className={`grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-line ${logo.tile}`}
    >
      <Image
        src={logo.src}
        alt={alt}
        width={64}
        height={64}
        unoptimized={logo.unoptimized}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

/* ── Sections ─────────────────────────────────────────────────────────────── */

function Hero({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).home;
  const profile = getProfile(locale);
  const [study] = profile.education;
  const [first, ...rest] = site.name.split(" ");

  return (
    <HeroFrame labelledBy="hero-name">
      <div aria-hidden className="f-scene f-human-only">
        <SiegenSky />
        <div className="f-scene__land" />
        <div className="f-scene__lights f-scene__lights--1" />
        <div className="f-scene__lights f-scene__lights--2" />
        <div className="f-scene__lights f-scene__lights--3" />
      </div>

      <div className="f-hero__text">
        <h1 id="hero-name" className="f-hero__name f-enter">
          <span>{first}</span> <span>{rest.join(" ")}</span>
        </h1>
        <p className="f-hero__lede">
          {t.ledeStart} <em>{t.ledeEnd}</em>
        </p>
        <p className="f-hero__where f-human-only">{t.where}</p>

        {/* What an agent reads that a person skims past. */}
        <ul className="f-hero__facts f-agent-only">
          <li data-key="role">{profile.role}</li>
          <li data-key="location">{profile.location}</li>
          <li data-key="status">{t.available}</li>
          <li data-key="aka">Deepak Khatri</li>
          <li data-key="studying">
            {study.degree}, {study.localName ?? study.school}
          </li>
          <li data-key="experience">{profile.yearsExperience}</li>
          <li data-key="principle">{t.ruleNew.join(" ")}</li>
          <li data-key="origin">Pakistan</li>
          <li data-key="contact">{site.author.email}</li>
        </ul>

        <div className="f-hero__actions">
          <a href="#work" className="folio-btn folio-btn--signal">
            {t.seeWork}
          </a>
          <a href={`mailto:${site.author.email}`} className="f-more">
            {t.emailMe}
          </a>
        </div>
      </div>

      <div className="f-hero__portrait">
        <Image
          src={PORTRAIT}
          alt={`${t.portrait} ${site.name}`}
          fill
          priority
          sizes="(min-width: 1024px) 47vw, 100vw"
        />
        <DotPortrait src={PORTRAIT} />
      </div>

      <div className="f-hero__foot">
        <p className="f-hero__caption f-human-only">
          <SkyCaption still={t.skyStill} night={t.skyNight} day={t.skyDay} />
        </p>
        <p className="f-hero__caption f-agent-only">
          {t.agentNote}{" "}
          <Link href="/agent.md" rel="alternate" type="text/markdown" className="link">
            {t.agentFile}
          </Link>
        </p>
        <ViewSwitch
          label={t.readAs}
          hint={t.readAsHint}
          human={t.human}
          agent={t.agent}
        />
      </div>
    </HeroFrame>
  );
}

function Intro({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).home;
  const profile = getProfile(locale);

  return (
    <section aria-labelledby="intro-title" className="folio-section">
      <div className="folio-wrap grid gap-[clamp(2.5rem,5vw,4.5rem)]">
        <SectionHead title={t.statement} id="intro-title" />

        <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
          <p className="f-numbers f-reveal">
            {t.numbers.split("**").map((part, index) =>
              index % 2 ? <strong key={index}>{part}</strong> : part
            )}
          </p>
          <div className="f-prose f-reveal">
            {profile.intro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p className="label">
              <Identity locale={locale} />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * How Deepak works, in his words: the rule he keeps instead of "if it works,
 * don't touch it", then the reason (Alan Kay on computing as pop culture)
 * and the four questions he asks of anything new. The tools close the
 * section as a sentence that is explicitly unfinished.
 */
function Principle({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).home;
  const { skills } = getProfile(locale);
  const tools = [...new Set(skills.flatMap((group) => group.items))];
  const lines = (items: string[], className: string) =>
    items.map((text, index) => (
      <Fragment key={text}>
        {index > 0 && " "}
        <span className={className} style={{ "--i": index } as CSSProperties}>
          <span>{text}</span>
        </span>
      </Fragment>
    ));

  return (
    <section
      id="principle"
      aria-labelledby="principle-title"
      className="f-principle folio-section scroll-mt-14"
    >
      <div className="folio-wrap grid gap-[clamp(3.5rem,7vw,6.5rem)]">
        <div className="f-maxim" data-reveal>
          <p className="f-maxim__old" lang={t.ruleOldLang || undefined}>
            <span className="sr-only">{t.ruleOldLabel}: </span>
            <s>{lines(t.ruleOld, "f-maxim__struck")}</s>
          </p>
          <h2 id="principle-title" className="f-maxim__new">
            <span className="sr-only">{t.ruleNewLabel}: </span>
            {lines(t.ruleNew, "f-maxim__line")}
          </h2>
          <p className="f-maxim__coda">{t.ruleCoda}</p>
        </div>

        <div className="grid gap-12 lg:grid-cols-2 lg:gap-x-[clamp(2rem,4vw,5rem)]">
          <figure className="f-quote f-reveal">
            <blockquote lang="en">
              <p>&ldquo;{t.quote}&rdquo;</p>
            </blockquote>
            <figcaption className="label leading-relaxed">
              {t.quoteAuthor}, {t.quoteSource}
              <span className="block text-faint">{t.quoteVia}</span>
            </figcaption>
          </figure>

          <div className="f-reveal grid content-start gap-6">
            <h3 className="f-history__title">{t.historyTitle}</h3>
            <p className="f-prose">{t.historyLead}</p>
            <ul className="f-history__list">
              {t.historyQuestions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
            <div className="f-prose">
              <p>{t.historyEnd}</p>
              <p>
                {t.toolsLead} {inWords(tools, locale)}. {t.toolsEnd}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Keyed by project id. Client and product names never appear here. */
type VisualText = { title: string; meta: string; label: string };

const visuals: Record<
  string,
  { render: () => ReactNode; text: Record<Locale, VisualText> }
> = {
  trading: {
    render: () => <TerminalVisual />,
    text: {
      en: {
        title: "BTC/USDT",
        meta: "One minute, simulated",
        label:
          "Illustration of the trading terminal: a live candlestick chart with a last-price line, volume bars, and an order book, on simulated data.",
      },
      de: {
        title: "BTC/USDT",
        meta: "Eine Minute, simuliert",
        label:
          "Skizze des Trading-Terminals: ein laufendes Candlestick-Chart mit letztem Kurs, Volumen und Orderbuch, mit simulierten Daten.",
      },
    },
  },
  erp: {
    render: () => <WorkflowVisual />,
    text: {
      en: {
        title: "Procurement",
        meta: "Approval chain",
        label:
          "Illustration of the ERP: a purchase request moving through its approval chain while the AI engine flags an unusual price.",
      },
      de: {
        title: "Beschaffung",
        meta: "Freigabe in Stufen",
        label:
          "Skizze des ERP: eine Bestellanforderung durchläuft ihre Freigabe, während die KI-Engine einen ungewöhnlichen Preis meldet.",
      },
    },
  },
  commerce: {
    render: () => <RagVisual />,
    text: {
      en: {
        title: "Support assistant",
        meta: "How an answer is made",
        label:
          "Illustration of the platform's support assistant: a question is embedded, matched against a Pinecone vector store, and answered by a fine-tuned Llama model from the retrieved context.",
      },
      de: {
        title: "Support-Assistent",
        meta: "So entsteht eine Antwort",
        label:
          "Skizze des Support-Assistenten: Eine Frage wird eingebettet, mit einem Pinecone-Vektorspeicher abgeglichen und von einem feinabgestimmten Llama-Modell aus dem gefundenen Kontext beantwortet.",
      },
    },
  },
};

function CaseStudy({
  project,
  lead,
  locale,
}: {
  project: Project;
  /** The first case gets the full width, its text beside the screen. */
  lead: boolean;
  locale: Locale;
}) {
  const t = getDictionary(locale).home;
  const visual = visuals[project.id];
  const titleId = `case-${project.id}`;

  return (
    <article
      className={`f-case${lead ? " f-case--lead" : ""}`}
      aria-labelledby={titleId}
    >
      {visual && (
        <div className="f-reveal min-w-0">
          <Instrument {...visual.text[locale]}>{visual.render()}</Instrument>
        </div>
      )}
      <div className="f-reveal grid content-start justify-items-start gap-4">
        <h3 id={titleId} className="f-case__name">
          {project.name}
        </h3>
        <p className="max-w-[54ch] leading-relaxed text-muted">{project.description}</p>
        <p className="max-w-[54ch] leading-relaxed text-muted">
          {t.builtWith} {inWords(project.stack, locale)}.
        </p>
        {project.url ? (
          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            className="f-more"
          >
            {t.visit} {new URL(project.url).host}
          </a>
        ) : (
          <a href="#contact" className="f-more">
            {t.privateWork}
          </a>
        )}
      </div>
    </article>
  );
}

function Work({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).home;
  const { projects } = getProfile(locale);

  return (
    <section
      id="work"
      aria-labelledby="work-title"
      className="folio-section scroll-mt-14"
    >
      <div className="folio-wrap grid gap-[clamp(2.5rem,5vw,4.5rem)]">
        <div className="grid gap-5">
          <SectionHead title={t.workTitle} id="work-title" />
          <p className="f-prose f-reveal">{t.workLead}</p>
        </div>
        <div className="f-cases">
          {projects.map((project, index) => (
            <CaseStudy
              key={project.id}
              project={project}
              lead={index === 0}
              locale={locale}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function Path({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).home;
  const profile = getProfile(locale);

  return (
    <section
      id="path"
      aria-labelledby="path-title"
      className="folio-section folio-section--tight scroll-mt-14"
    >
      <div className="folio-wrap grid gap-12">
        <SectionHead title={t.pathTitle} id="path-title" />
        {/* min-w-0: the drawing scrolls inside its own box on phones instead
            of widening the page. */}
        <div className="f-reveal min-w-0">
          <PathGraph profile={profile} labels={{ now: t.now }} />
        </div>
      </div>
    </section>
  );
}

export function HomeView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const profile = getProfile(locale);
  const posts = getAllPosts();
  const latest = posts.slice(0, 4);
  const courses = getAllCourses();

  return (
    <>
      <JsonLd data={graph(profilePageSchema("/", locale), portfolioItemListSchema())} />
      <Hero locale={locale} />
      <Intro locale={locale} />
      <Principle locale={locale} />
      <Work locale={locale} />
      <Path locale={locale} />
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
      {/* Experience */}
      <section className="border-b border-line py-12 sm:py-16">
        <div className="mb-9 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="label">{t.home.experience}</h2>
            <p className="mt-3 max-w-2xl font-display text-2xl font-medium leading-tight text-ink">
              {t.home.experienceLead}
            </p>
          </div>
          <p className="label text-faint">{profile.yearsExperience}</p>
        </div>
        <div className="divide-y divide-line border-y border-line">
          {profile.experience.map((job) => {
            const duration = formatDuration(job.start, job.end, locale);
            return (
              <article
                key={job.company}
                className="grid gap-6 py-8 sm:grid-cols-[10rem_1fr] sm:gap-10"
              >
                <div className="flex items-start justify-between gap-4 sm:block">
                  <CompanyLogo company={job.company} />
                  <div className="mt-1 text-right sm:mt-4 sm:text-left">
                    <p className="label text-faint">{job.employmentType}</p>
                    <p className="label mt-1 text-faint">{duration}</p>
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                    <div>
                      <h3 className="font-display text-2xl font-medium leading-tight text-ink">
                        {job.company}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-muted">
                        {job.employmentType} / {duration}
                      </p>
                      {job.location && (
                        <p className="mt-1 text-sm text-faint">
                          {job.location}
                        </p>
                      )}
                    </div>
                    <p className="label text-faint">
                      {formatPeriod(job.start, job.end, locale)}
                    </p>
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
                            {formatPeriod(role.start, role.end, locale)} /{" "}
                            {formatDuration(role.start, role.end, locale)}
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
            );
          })}
        </div>
      </section>

      {/* Education */}
      <section
        id="education"
        className="scroll-mt-20 border-b border-line py-12 sm:py-16"
      >
        <div className="mb-9">
          <h2 className="label">{t.home.education}</h2>
          <p className="mt-3 max-w-2xl font-display text-2xl font-medium leading-tight text-ink">
            {t.home.educationLead}
          </p>
        </div>
        <div className="divide-y divide-line border-y border-line">
          {profile.education.map((entry) => (
            <EducationEntry key={entry.id} entry={entry} locale={locale} />
          ))}
        </div>
      </section>

      {/* Guides */}
      {courses.length > 0 && (
        <section className="border-b border-line py-12 sm:py-16">
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="label">
              {t.home.guides}
              {t.home.inEnglish && (
                <span className="text-faint"> · {t.home.inEnglish}</span>
              )}
            </h2>
            <Link
              href="/learn"
              className="label transition-colors hover:text-ink"
            >
              {t.home.allGuides} →
            </Link>
          </div>
          <div className="grid max-w-[58rem] gap-4 sm:grid-cols-2">
            {courses.slice(0, 2).map((course) => (
              <GuideCard
                key={course.slug}
                course={course}
                headingLevel="h3"
                compact
                locale={locale}
              />
            ))}
          </div>
        </section>
      )}

      {/* Latest writing */}
      <section className="py-12 sm:py-16">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="label">
            {t.home.latestWriting}
            {t.home.inEnglish && (
              <span className="text-faint"> · {t.home.inEnglish}</span>
            )}
          </h2>
          {posts.length > latest.length && (
            <Link
              href={localizePath("/writing", locale)}
              className="label transition-colors hover:text-ink"
            >
              {t.home.allWriting} →
            </Link>
          )}
        </div>
        {latest.length > 0 ? (
          <PostList posts={latest} locale={locale} />
        ) : (
          <p className="border-t border-line py-10 text-muted">
            {t.home.empty}
          </p>
        )}
      </section>
      </div>
    </>
  );
}
