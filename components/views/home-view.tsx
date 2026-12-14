import Image from "next/image";
import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { getAllPosts } from "@/lib/posts";
import { getAllCourses } from "@/lib/courses";
import { site } from "@/lib/site";
import type { Education, Job, Project } from "@/lib/profile";
import { formatDuration, formatPeriod } from "@/lib/format";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getProfile } from "@/lib/i18n/profile";
import { PostList } from "@/components/post-list";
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
  "siegen-msc": { src: "/university-siegen-logo.png", tile: "bg-white p-1.5" },
  "comsats-bs": { src: "/comsats.jpeg", tile: "bg-white p-0.5" },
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

const shortName = (company: string) =>
  company.split("|")[0].replace("™", "").trim();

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

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="grid max-w-[72ch] list-disc gap-2.5 pl-5 leading-relaxed text-muted marker:text-faint">
      {items.map((bullet) => (
        <li key={bullet}>{bullet}</li>
      ))}
    </ul>
  );
}

function JobEntry({ job, locale }: { job: Job; locale: Locale }) {
  const t = getDictionary(locale).home;
  return (
    <article className="f-entry f-reveal">
      <div className="flex items-start gap-4">
        <Logo id={job.company} alt={`${shortName(job.company)} logo`} />
        <div className="grid gap-1.5">
          <h4 className="f-entry__org">{shortName(job.company)}</h4>
          <p className="label">
            {job.employmentType}, {formatDuration(job.start, job.end, locale)}
          </p>
          <p className="label text-faint">{formatPeriod(job.start, job.end, locale)}</p>
        </div>
      </div>

      <div className="grid gap-8">
        {job.roles.map((role) => {
          const featured = role.featured ?? role.bullets.map((_, i) => i).slice(0, 3);
          const shown = featured.map((i) => role.bullets[i]).filter(Boolean);
          const rest = role.bullets.filter((_, i) => !featured.includes(i));
          return (
            <section key={role.role} className="grid gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h5 className="f-entry__role">{role.role}</h5>
                <p className="label">
                  {formatPeriod(role.start, role.end, locale)} (
                  {formatDuration(role.start, role.end, locale)})
                </p>
              </div>
              <Bullets items={shown} />
              {rest.length > 0 && (
                <details>
                  <summary className="f-more cursor-pointer !text-base">
                    <span className="f-entry__more-closed">
                      {t.showAll} ({role.bullets.length})
                    </span>
                    <span className="f-entry__more-open">{t.showLess}</span>
                  </summary>
                  <div className="mt-4">
                    <Bullets items={rest} />
                  </div>
                </details>
              )}
            </section>
          );
        })}
      </div>
    </article>
  );
}

function StudyEntry({ entry, locale }: { entry: Education; locale: Locale }) {
  const t = getDictionary(locale).home;
  const running = entry.end === null;
  const localName =
    entry.localName && entry.localName !== entry.school ? entry.localName : null;

  return (
    <article className="f-entry f-reveal">
      <div className="flex items-start gap-4">
        <Logo id={entry.id} alt={`${entry.localName ?? entry.school} logo`} />
        <div className="grid gap-1.5">
          <h4 className="f-entry__org">{entry.degree}</h4>
          <p className="label">
            {formatPeriod(entry.start, entry.end, locale)}
            {running && entry.expectedEnd && ` (${t.expected} ${entry.expectedEnd})`}
          </p>
        </div>
      </div>

      <div className="grid content-start gap-4">
        <p className="text-[1.05rem] font-semibold text-ink">
          {entry.url ? (
            <a href={entry.url} target="_blank" rel="noopener noreferrer" className="link">
              {entry.school}
            </a>
          ) : (
            entry.school
          )}
          {localName && (
            <span lang="de" className="font-normal text-faint">
              , {localName}
            </span>
          )}
          <span className="label mt-1 flex items-center gap-1.5 text-faint">
            {entry.countryCode === "DE" && <GermanFlag className="w-4" />}
            {entry.location}
          </span>
        </p>
        {entry.specialization && (
          <p className="grid gap-1">
            <span className="label text-muted">{t.specialization}</span>
            <span className="text-xl font-semibold leading-snug text-ink">
              {entry.specialization}
            </span>
            {entry.department && (
              <span className="text-sm text-muted">{entry.department}</span>
            )}
          </p>
        )}
        <p className="max-w-[62ch] leading-relaxed text-muted">{entry.summary}</p>
        {entry.focus && (
          <p className="label text-faint">{entry.focus.join(", ")}</p>
        )}
      </div>
    </article>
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

        <div className="grid gap-4">
          <h3 className="text-xl font-semibold text-ink">{t.experience}</h3>
          <div>
            {profile.experience.map((job) => (
              <JobEntry key={job.company} job={job} locale={locale} />
            ))}
          </div>
        </div>

        <div id="education" className="grid scroll-mt-20 gap-4">
          <h3 className="text-xl font-semibold text-ink">{t.education}</h3>
          <div>
            {profile.education.map((entry) => (
              <StudyEntry key={entry.id} entry={entry} locale={locale} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Guides({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const courses = getAllCourses().slice(0, 3);
  if (courses.length === 0) return null;
  const contentLang = locale === "en" ? undefined : "en";

  return (
    <section aria-labelledby="guides-title" className="folio-section folio-section--tight">
      <div className="folio-wrap grid gap-12">
        <div className="grid gap-5">
          <SectionHead
            title={t.home.guidesTitle}
            id="guides-title"
            aside={
              <Link href="/learn" className="f-more">
                {t.home.allGuides}
              </Link>
            }
          />
          <p className="f-prose f-reveal">
            {t.home.guidesLead}
            {t.home.inEnglish && ` (${t.home.inEnglish})`}
          </p>
        </div>
        <ul className="grid gap-x-8 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <li key={course.slug} className="f-reveal">
              <Link href={`/learn/${course.slug}`} className="f-guide">
                <div className="f-guide__cover">
                  {course.cover && (
                    // eslint-disable-next-line @next/next/no-img-element -- cover plates can be data URLs
                    <img src={course.cover} alt="" loading="lazy" decoding="async" />
                  )}
                </div>
                <div className="grid gap-2">
                  <h3 lang={contentLang} className="f-guide__title">
                    {course.title}
                  </h3>
                  <p lang={contentLang} className="line-clamp-3 leading-relaxed text-muted">
                    {course.description}
                  </p>
                  <p className="label text-faint">
                    {course.lessonCount}{" "}
                    {course.lessonCount === 1 ? t.guides.lesson : t.guides.lessons},{" "}
                    {course.totalReadingTime} {t.guides.min}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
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
      <Guides locale={locale} />
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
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
