import { site, absoluteUrl } from "./site";
import type { Post } from "./posts";
import { toISODate } from "./format";

/**
 * Schema.org JSON-LD builders. These give search engines an explicit,
 * machine-readable model of the site, its author, and each article —
 * which is what actually moves the needle on rich results, far more than
 * meta-tag stuffing.
 */

const personId = `${site.url}/#person`;
const websiteId = `${site.url}/#website`;

export function personSchema() {
  return {
    "@type": "Person",
    "@id": personId,
    name: site.author.name,
    url: site.url,
    email: site.author.email,
    jobTitle: site.author.jobTitle,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Karachi",
      addressCountry: "PK",
    },
    sameAs: [`https://github.com/${site.author.github}`],
  };
}

export function websiteSchema() {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    url: site.url,
    name: site.name,
    description: site.description,
    inLanguage: site.lang,
    publisher: { "@id": personId },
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
