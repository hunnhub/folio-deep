import type { Metadata } from "next";
import { getPostBySlug, getAllTags, tagSlug } from "../posts";
import { toISODate } from "../format";
import { site } from "../site";
import { localizePath, type Locale } from "./config";
import { getDictionary } from "./dictionary";
import {
  bilingualAlternates,
  feedAlternates,
  openGraphLocale,
} from "./metadata";

/**
 * The portfolio card for a language (app/opengraph-image.tsx and its /de
 * twin). Named explicitly because a page that sets `openGraph` replaces its
 * parent's whole object, file-based image included.
 */
function socialImage(locale: Locale) {
  return {
    url: localizePath("/opengraph-image", locale),
    width: 1200,
    height: 630,
    alt: `${site.name}, ${getDictionary(locale).meta.tagline}`,
  };
}

/**
 * Metadata for the portfolio pages that exist in both languages, so the
 * English route and its /de twin are built from one definition and always
 * point at each other.
 */

export function homeMetadata(locale: Locale): Metadata {
  const t = getDictionary(locale).meta;
  const title = `${site.name} · ${t.title}`;
  return {
    title: { absolute: title },
    description: t.description,
    alternates: bilingualAlternates("/", locale, feedAlternates),
    openGraph: {
      type: "website",
      siteName: site.name,
      title,
      description: t.description,
      url: localizePath("/", locale),
      images: [socialImage(locale)],
      ...openGraphLocale(locale),
    },
    twitter: {
      card: "summary_large_image",
      title: site.name,
      description: t.description,
      images: [socialImage(locale)],
    },
  };
}

export function aboutMetadata(locale: Locale): Metadata {
  const t = getDictionary(locale);
  return {
    title: t.nav.about,
    description: t.meta.aboutDescription,
    alternates: bilingualAlternates("/about", locale),
    openGraph: {
      type: "profile",
      siteName: site.name,
      title: `${t.nav.about} · ${site.name}`,
      description: t.meta.aboutOgDescription,
      url: localizePath("/about", locale),
      images: [socialImage(locale)],
      ...openGraphLocale(locale),
    },
  };
}

export function writingMetadata(locale: Locale): Metadata {
  const t = getDictionary(locale);
  return {
    title: t.nav.writing,
    description: t.meta.writingDescription,
    alternates: bilingualAlternates("/writing", locale),
    openGraph: {
      type: "website",
      siteName: site.name,
      title: `${t.nav.writing} · ${site.name}`,
      description: t.meta.writingOgDescription,
      url: localizePath("/writing", locale),
      images: [socialImage(locale)],
      ...openGraphLocale(locale),
    },
  };
}

/**
 * An essay is written once, in English, so its German page is the same text
 * in German chrome. It names the English URL as canonical and carries no
 * hreflang: search engines should index the essay once, at its English URL.
 */
export function postMetadata(slug: string): Metadata {
  const post = getPostBySlug(slug);
  if (!post) return {};

  const url = `/writing/${slug}`;
  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url,
      siteName: site.name,
      locale: "en_US",
      publishedTime: toISODate(post.date),
      modifiedTime: toISODate(post.updated ?? post.date),
      authors: [site.author.name],
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

export function resolveTag(slug: string): string | null {
  return getAllTags().find((t) => tagSlug(t.tag) === slug)?.tag ?? null;
}

/** Tag pages list English essays, so like essays they are indexed once, in English. */
export function tagMetadata(slug: string, locale: Locale): Metadata {
  const tag = resolveTag(slug);
  if (!tag) return {};

  const t = getDictionary(locale).writing;
  const writing = getDictionary(locale).nav.writing;
  // German opens its quotes low: „Thema“.
  const quoted = locale === "de" ? `„${tag}“` : `“${tag}”`;
  return {
    title: `${tag} · ${writing}`,
    description: `${t.taggedDescription} ${quoted}.`,
    alternates: { canonical: `/tags/${slug}` },
    openGraph: {
      type: "website",
      title: `${t.taggedTitle} ${quoted} · ${site.name}`,
      description: `${t.taggedDescription} ${quoted}.`,
      url: `/tags/${slug}`,
      images: [socialImage(locale)],
    },
  };
}

/**
 * The Impressum and privacy policy. Reachable from every page but kept out
 * of search results, so the postal address is not indexed.
 */
export function legalMetadata(
  page: "/imprint" | "/privacy",
  locale: Locale
): Metadata {
  const titles = {
    "/imprint": { en: "Imprint", de: "Impressum" },
    "/privacy": { en: "Privacy policy", de: "Datenschutzerklärung" },
  } as const;
  const title = titles[page][locale];
  return {
    title,
    description:
      locale === "de"
        ? `${title} von ${site.name}.`
        : `${title} of ${site.name}.`,
    alternates: bilingualAlternates(page, locale),
    robots: { index: false, follow: true },
  };
}
