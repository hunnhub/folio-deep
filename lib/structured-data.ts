import { site, absoluteUrl } from "./site";
import { profile } from "./profile";
import type { Post } from "./posts";
import { toISODate } from "./format";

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
      "Deepak Kumar Khatri, also known as Deepak Khatri, is a Pakistan-based full-stack and AI systems software engineer educated at COMSATS University Islamabad.",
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
    },
    nationality: {
      "@type": "Country",
      name: "Pakistan",
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Karachi",
      addressCountry: "PK",
    },
    knowsAbout: [
      "Full-stack software engineering",
      "AI systems",
      "Retrieval augmented generation",
      "System design",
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
    inLanguage: site.lang,
    publisher: { "@id": personId },
    hasPart: [
      { "@id": `${absoluteUrl("/agent.md")}#document` },
      { "@id": `${absoluteUrl("/llms.txt")}#document` },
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

export function profilePageSchema(path = "/") {
  const url = absoluteUrl(path);

  return {
    "@type": "ProfilePage",
    "@id": `${url}#profile-page`,
    url,
    name: `${site.name} software engineering profile`,
    description: site.description,
    inLanguage: site.lang,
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
