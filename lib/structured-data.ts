import { site, guides, absoluteUrl } from "./site";
import { profile } from "./profile";
import type { Post } from "./posts";
import type { Course, LessonMeta } from "./courses";
import { toISODate } from "./format";
import { localizePath, locales, type Locale } from "./i18n/config";
import { getDictionary } from "./i18n/dictionary";

/**
 * Schema.org JSON-LD builders. These give search engines an explicit,
 * machine-readable model of the site, its author, and each article,
 * which is what actually moves the needle on rich results, far more than
 * meta-tag stuffing.
 */

const personId = `${site.url}/#person`;
const websiteId = `${site.url}/#website`;

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function projectId(name: string) {
  return `${site.url}/#project-${slugify(name)}`;
}

const skillNames = [...new Set(profile.skills.flatMap((group) => group.items))];

export function personSchema() {
  return {
    "@type": "Person",
    "@id": personId,
    name: site.author.name,
    alternateName: site.aliases,
    description: site.description,
    disambiguatingDescription:
      "Deepak Kumar Khatri, also known as Deepak Khatri, is a full-stack and AI systems software engineer in Siegen, Germany, originally from Pakistan. He is an M.Sc. Computer Science student at the University of Siegen and a BS Computer Science graduate of COMSATS University Islamabad.",
    url: site.url,
    image: absoluteUrl("/deepak-kumar.jpg"),
    email: site.author.email,
    jobTitle: site.author.jobTitle,
    hasOccupation: {
      "@type": "Occupation",
      name: site.author.jobTitle,
      description: profile.focus,
      skills: skillNames.join(", "),
    },
    worksFor: {
      "@type": "Organization",
      name: profile.experience[0].company,
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "COMSATS University Islamabad",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Islamabad",
        addressCountry: "PK",
      },
    },
    affiliation: {
      "@type": "CollegeOrUniversity",
      name: "University of Siegen",
      alternateName: "Universität Siegen",
      url: "https://www.uni-siegen.de/",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Siegen",
        addressRegion: "North Rhine-Westphalia",
        addressCountry: "DE",
      },
    },
    hasCredential: profile.education
      .filter((entry) => entry.end !== null)
      .map((entry) => ({
        "@type": "EducationalOccupationalCredential",
        name: entry.degree,
        credentialCategory: "degree",
        recognizedBy: { "@type": "CollegeOrUniversity", name: entry.school },
      })),
    nationality: {
      "@type": "Country",
      name: "Pakistan",
    },
    homeLocation: {
      "@type": "Place",
      name: profile.locationLong,
      address: {
        "@type": "PostalAddress",
        addressLocality: profile.city,
        addressRegion: profile.region,
        addressCountry: profile.countryCode,
      },
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: profile.city,
      addressRegion: profile.region,
      addressCountry: profile.countryCode,
    },
    knowsAbout: [
      "Full-stack software engineering",
      "AI systems",
      "Retrieval augmented generation",
      "System design",
      "Complex and Intelligent Software Systems",
      ...skillNames,
    ],
    sameAs: [`https://github.com/${site.author.github}`],
    workExample: profile.projects.map((project) => ({
      "@id": projectId(project.name),
    })),
    subjectOf: [
      {
        "@type": "DigitalDocument",
        name: `${site.name} agent-readable Markdown profile`,
        url: absoluteUrl("/agent.md"),
        encodingFormat: "text/markdown",
      },
      {
        "@type": "DigitalDocument",
        name: `${site.name} llms.txt`,
        url: absoluteUrl("/llms.txt"),
        encodingFormat: "text/plain",
      },
    ],
  };
}

export function websiteSchema() {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    url: site.url,
    name: site.name,
    alternateName: site.aliases,
    description: site.description,
    inLanguage: [...locales],
    publisher: { "@id": personId },
    hasPart: [
      { "@id": `${absoluteUrl("/agent.md")}#document` },
      { "@id": `${absoluteUrl("/llms.txt")}#document` },
      {
        "@type": "CollectionPage",
        "@id": `${absoluteUrl(guides.path)}#collection`,
        url: absoluteUrl(guides.path),
        name: guides.name,
        description: guides.description,
      },
    ],
  };
}

function projectSchema(project: (typeof profile.projects)[number]) {
  return {
    "@type": "CreativeWork",
    "@id": projectId(project.name),
    name: project.name,
    description: project.description,
    applicationCategory: project.kind,
    keywords: project.stack.join(", "),
    creator: { "@id": personId },
    isPartOf: { "@id": websiteId },
    ...(project.url ? { url: project.url } : {}),
  };
}

export function portfolioItemListSchema() {
  return {
    "@type": "ItemList",
    "@id": `${site.url}/#portfolio-work`,
    name: `${site.name} selected software engineering work`,
    itemListElement: profile.projects.map((project, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: projectSchema(project),
    })),
  };
}

/**
 * The profile page in one language. `path` is the English path; the German
 * twin lives under /de and describes the same Person.
 */
export function profilePageSchema(path = "/", locale: Locale = "en") {
  const url = absoluteUrl(localizePath(path, locale));

  return {
    "@type": "ProfilePage",
    "@id": `${url}#profile-page`,
    url,
    name:
      locale === "de"
        ? `${site.name}, Software-Engineering-Profil`
        : `${site.name} software engineering profile`,
    description: getDictionary(locale).meta.description,
    inLanguage: locale,
    isPartOf: { "@id": websiteId },
    about: { "@id": personId },
    mainEntity: { "@id": personId },
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: absoluteUrl("/deepak-kumar.jpg"),
    },
  };
}

export function agentMarkdownSchema() {
  return {
    "@type": "DigitalDocument",
    "@id": `${absoluteUrl("/agent.md")}#document`,
    url: absoluteUrl("/agent.md"),
    name: `${site.name} agent-readable Markdown profile`,
    description:
      "A detailed Markdown profile for AI agents, search assistants, recruiters, and collaborators.",
    encodingFormat: "text/markdown",
    inLanguage: site.lang,
    about: { "@id": personId },
    author: { "@id": personId },
    isPartOf: { "@id": websiteId },
  };
}

export function llmsTxtSchema() {
  return {
    "@type": "DigitalDocument",
    "@id": `${absoluteUrl("/llms.txt")}#document`,
    url: absoluteUrl("/llms.txt"),
    name: `${site.name} llms.txt`,
    description:
      "A concise agent discovery map pointing to the portfolio's key machine-readable resources.",
    encodingFormat: "text/plain",
    inLanguage: site.lang,
    about: { "@id": personId },
    author: { "@id": personId },
    isPartOf: { "@id": websiteId },
  };
}

export function blogPostingSchema(post: Post) {
  const url = absoluteUrl(`/writing/${post.slug}`);
  return {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.title,
    description: post.description,
    url,
    datePublished: toISODate(post.date),
    dateModified: toISODate(post.updated ?? post.date),
    image: absoluteUrl(`/writing/${post.slug}/opengraph-image`),
    keywords: post.tags.join(", "),
    inLanguage: site.lang,
    author: { "@id": personId },
    publisher: { "@id": personId },
    isPartOf: { "@id": websiteId },
    mainEntityOfPage: url,
  };
}

/**
 * The Deepak Guides shelf as a CollectionPage holding an ItemList of Course
 * entries. Built from whatever courses are visible, so production structured
 * data only ever names published guides.
 */
export function guidesCollectionSchema(courses: Course[]) {
  return {
    "@type": "CollectionPage",
    "@id": `${absoluteUrl(guides.path)}#collection`,
    url: absoluteUrl(guides.path),
    name: guides.name,
    description: guides.description,
    inLanguage: site.lang,
    isPartOf: { "@id": websiteId },
    publisher: { "@id": personId },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: courses.map((course, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Course",
          "@id": `${absoluteUrl(`${guides.path}/${course.slug}`)}#course`,
          name: course.title,
          description: course.description,
          url: absoluteUrl(`${guides.path}/${course.slug}`),
          provider: { "@id": personId },
        },
      })),
    },
  };
}

function courseId(slug: string) {
  return `${absoluteUrl(`${guides.path}/${slug}`)}#course`;
}

/**
 * One guide as a schema.org Course. The @id matches the ItemList entries in
 * `guidesCollectionSchema`, so the shelf and the course page describe the same
 * node. Guides are free and self-paced; the offer and course instance say so
 * in the vocabulary Google's course markup expects.
 */
export function courseSchema(course: Course) {
  const url = absoluteUrl(`${guides.path}/${course.slug}`);
  return {
    "@type": "Course",
    "@id": courseId(course.slug),
    name: course.title,
    description: course.description,
    url,
    inLanguage: site.lang,
    provider: { "@id": personId },
    publisher: { "@id": personId },
    isPartOf: { "@id": websiteId },
    offers: { "@type": "Offer", category: "Free", price: 0, priceCurrency: "USD" },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseWorkload: `PT${course.totalReadingTime}M`,
    },
    mainEntityOfPage: url,
  };
}

/**
 * One lesson as an Article that is also a LearningResource, tied to its
 * Course by @id so crawlers see the lessons as parts of one learning path.
 */
export function lessonSchema(
  course: Course,
  lesson: LessonMeta,
  position: { index: number; total: number }
) {
  const url = absoluteUrl(`${guides.path}/${course.slug}/${lesson.slug}`);
  return {
    "@type": ["Article", "LearningResource"],
    "@id": `${url}#lesson`,
    headline: lesson.title,
    name: lesson.title,
    description:
      lesson.description ??
      `${lesson.title}, lesson ${position.index + 1} of ${position.total} in the ${course.title} guide.`,
    url,
    position: position.index + 1,
    timeRequired: `PT${lesson.readingTime}M`,
    inLanguage: site.lang,
    author: { "@id": personId },
    publisher: { "@id": personId },
    isPartOf: { "@id": courseId(course.slug) },
    mainEntityOfPage: url,
  };
}

export function breadcrumbSchema(
  items: Array<{ name: string; path: string }>
) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Wrap one or more schema nodes in a single @graph document. */
export function graph(...nodes: object[]) {
  return {
    "@context": "https://schema.org",
    "@graph": nodes,
  };
}
