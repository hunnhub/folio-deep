/**
 * Languages for the portfolio. English lives at the bare paths ("/about") and
 * German under a "/de" prefix ("/de/about"), so each language has its own
 * crawlable URL and the two can point at each other with hreflang.
 *
 * Only the portfolio is translated. Deepak Guides (/learn), the feeds, and the
 * agent files stay English, and essays keep their English text while the
 * German chrome around them is translated.
 *
 * The proxy, server components, and client components all import this file,
 * so it stays free of dependencies.
 */

export const locales = ["en", "de"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** Remembers a reader's explicit choice. Written only by the language switcher. */
export const LOCALE_COOKIE = "site-locale";
/** `?lang=de` on a portfolio URL stores the choice and redirects to the clean URL. */
export const LOCALE_PARAM = "lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const localeInfo: Record<
  Locale,
  {
    /** The language's own name, shown in the switcher. */
    name: string;
    short: string;
    ogLocale: string;
    /** BCP 47 tag for Intl formatting. */
    intl: string;
  }
> = {
  en: { name: "English", short: "EN", ogLocale: "en_US", intl: "en-US" },
  de: { name: "Deutsch", short: "DE", ogLocale: "de_DE", intl: "de-DE" },
};

export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === "string" && (locales as readonly string[]).includes(value)
  );
}

/**
 * Visitors from these countries see German first when they have not picked a
 * language themselves: Europe, as ISO 3166-1 alpha-2 codes. Narrow the list
 * (to Germany, Austria and Switzerland, say) to change who starts in German.
 */
export const GERMAN_FIRST_COUNTRIES: ReadonlySet<string> = new Set([
  // European Union
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE",
  // Rest of the EEA, Switzerland, and the United Kingdom
  "IS", "LI", "NO", "CH", "GB",
  // Microstates and dependencies
  "AD", "MC", "SM", "VA", "GI", "IM", "JE", "GG", "FO", "AX", "SJ",
  // Western Balkans and Eastern Europe
  "AL", "BA", "ME", "MK", "RS", "XK", "MD", "UA", "BY",
]);

/** Portfolio routes that exist in both languages, written as English paths. */
const BILINGUAL_ROUTES = [
  /^\/$/,
  /^\/about$/,
  /^\/writing$/,
  /^\/writing\/[^/]+$/,
  /^\/tags\/[^/]+$/,
  /^\/imprint$/,
  /^\/privacy$/,
];

/**
 * German pages whose slug is not the English one. The legal pages go by the
 * names German readers look for: /de/impressum and /de/datenschutz.
 */
const GERMAN_SLUGS: Record<string, string> = {
  "/imprint": "/impressum",
  "/privacy": "/datenschutz",
};
const ENGLISH_SLUGS: Record<string, string> = Object.fromEntries(
  Object.entries(GERMAN_SLUGS).map(([en, de]) => [de, en])
);

/** Whether an English path (no query or hash) has a German twin. */
export function hasGermanVersion(path: string): boolean {
  return BILINGUAL_ROUTES.some((route) => route.test(path));
}

/**
 * Split the locale prefix off a pathname:
 * "/de/about" is German "/about", "/about" is English "/about".
 */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  if (pathname === "/de") return { locale: "de", path: "/" };
  if (pathname.startsWith("/de/")) {
    const path = pathname.slice(3);
    return { locale: "de", path: ENGLISH_SLUGS[path] ?? path };
  }
  return { locale: "en", path: pathname || "/" };
}

/** The inverse of `splitLocale`: ("/about", "de") gives "/de/about". */
export function localizePath(path: string, locale: Locale): string {
  if (locale === "en") return path;
  return path === "/" ? "/de" : `/de${GERMAN_SLUGS[path] ?? path}`;
}

/**
 * A link target in the given language. Only routes with a German twin move
 * under /de; everything else (guides, feeds, files, mail) is left alone, as
 * are the query and hash.
 */
export function localizeHref(href: string, locale: Locale): string {
  if (locale === "en" || !href.startsWith("/") || href.startsWith("//")) {
    return href;
  }
  const cut = href.search(/[?#]/);
  const path = cut === -1 ? href : href.slice(0, cut);
  const rest = cut === -1 ? "" : href.slice(cut);
  return hasGermanVersion(path) ? `${localizePath(path, locale)}${rest}` : href;
}

/**
 * Where the switcher sends a reader who is on `pathname` and wants `locale`:
 * the same page in the other language when it has one, otherwise that
 * language's home page.
 */
export function counterpartPath(pathname: string, locale: Locale): string {
  const { path } = splitLocale(pathname);
  return hasGermanVersion(path)
    ? localizePath(path, locale)
    : localizePath("/", locale);
}
