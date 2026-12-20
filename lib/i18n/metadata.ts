import type { Metadata } from "next";
import { site } from "../site";
import { localeInfo, localizePath, locales, type Locale } from "./config";

type Alternates = NonNullable<Metadata["alternates"]>;

/**
 * hreflang links for a page that exists in both languages, given its English
 * path. English doubles as the x-default for readers in any other language.
 */
export function languageAlternates(path: string): Alternates["languages"] {
  return {
    ...Object.fromEntries(
      locales.map((locale) => [locale, localizePath(path, locale)])
    ),
    "x-default": path,
  };
}

/** Canonical plus hreflang for one language of a bilingual page. */
export function bilingualAlternates(
  path: string,
  locale: Locale,
  extra: Pick<Alternates, "types"> = {}
): Alternates {
  return {
    canonical: localizePath(path, locale),
    languages: languageAlternates(path),
    ...extra,
  };
}

/** The feeds and agent files, which the home pages advertise in <head>. */
export const feedAlternates: Pick<Alternates, "types"> = {
  types: {
    "application/rss+xml": [{ url: "/feed.xml", title: `${site.name} RSS` }],
    "text/markdown": [
      { url: "/agent.md", title: `${site.name} agent-readable profile` },
    ],
    "text/plain": [{ url: "/llms.txt", title: `${site.name} llms.txt` }],
  },
};

/** og:locale for a page, with the other language as og:locale:alternate. */
export function openGraphLocale(locale: Locale) {
  return {
    locale: localeInfo[locale].ogLocale,
    alternateLocale: locales
      .filter((other) => other !== locale)
      .map((other) => localeInfo[other].ogLocale),
  };
}
