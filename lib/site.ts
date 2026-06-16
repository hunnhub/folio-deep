/**
 * Single source of truth for site-wide identity and configuration.
 *
 * Everything that needs the author's name, the canonical URL, social
 * handles, or navigation reads from here so the values stay consistent
 * across pages, metadata, structured data, the RSS feed, and OG images.
 */

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://devdeepakfolio.vercel.app/"
).replace(/\/$/, "");

export const site = {
  /** Canonical origin, no trailing slash. Override with NEXT_PUBLIC_SITE_URL. */
  url: siteUrl,

  /** The publication's name. */
  name: "Deepak Kumar",

  /** A short, specific line that sits under the name. Not marketing copy. */
  tagline: "Software engineer building full-stack products and the AI systems behind them.",

  /** Used for meta descriptions and the home intro. Written, not generated-sounding. */
  description:
    "Deepak Kumar is a software engineer in Karachi focused on full-stack web and AI systems. Part portfolio, part notebook: selected work, plus essays on engineering, systems, and the things he keeps learning.",

  /** Default social card language. */
  locale: "en_US",
  lang: "en",

  author: {
    name: "Deepak Kumar",
    /** How the name is signed at the foot of an essay. */
    shortName: "Deepak",
    email: "khatrideepak112@gmail.com",
    url: siteUrl,
    jobTitle: "Software Engineer",
    github: "DeepakKumarKhatri",
  },

  /** Primary navigation. Order matters; it's how the header renders. */
  nav: [
    { href: "/learn", label: "Learn" },
    { href: "/writing", label: "Writing" },
    { href: "/about", label: "About" },
  ] as const,

  /** External links surfaced in the footer and About page. */
  social: [
    { href: "https://github.com/DeepakKumarKhatri", label: "GitHub" },
    { href: "mailto:khatrideepak112@gmail.com", label: "Email" },
  ] as const,

  /** Year the site started, used for the footer copyright range. */
  startYear: 2021,
} as const;

/** Build an absolute URL from a site-relative path. */
export function absoluteUrl(path = "/"): string {
  return new URL(path, site.url).toString();
}
