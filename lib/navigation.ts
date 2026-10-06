import { site } from "./site";
import { localizeHref, type Locale } from "./i18n/config";
import { getDictionary } from "./i18n/dictionary";

export type NavItem = {
  href: string;
  label: string;
};

const labelKey = {
  "/writing": "writing",
  "/about": "about",
} as const;

/**
 * The portfolio's primary links in one language. Guides stay at /learn in
 * both languages; the rest move under /de for German.
 */
export function getPrimaryNav(locale: Locale = "en"): NavItem[] {
  const t = getDictionary(locale).nav;
  return [
    { href: "/learn", label: t.learn },
    ...site.nav.map((item) => ({
      href: localizeHref(item.href, locale),
      label: t[labelKey[item.href]],
    })),
  ];
}
