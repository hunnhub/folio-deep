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
  name: "Deepak Kumar Khatri",

  /** Search/entity aliases that should point back to the same person. */
  aliases: [
    "Deepak Khatri",
    "Deepak Kumar",
    "Deepak Kumar Khatri",
    "Deepak from Pakistan",
    "Deepak from COMSATS Islamabad",
    "Deepak from COMSATS ISB",
  ],

  /** A short, specific line that sits under the name. Not marketing copy. */
  tagline:
    "Software engineer from Pakistan building full-stack products and AI systems.",

  /** Used for meta descriptions and the home intro. Written, not generated-sounding. */
  description:
    "Deepak Kumar Khatri, also known as Deepak Khatri, is a software engineer from Pakistan and COMSATS University Islamabad CS graduate focused on full-stack web and AI systems.",

  /** Default social card language. */
  locale: "en_US",
  lang: "en",

  author: {
    name: "Deepak Kumar Khatri",
    /** How the name is signed at the foot of an essay. */
    shortName: "Deepak Khatri",
    email: "khatrideepak112@gmail.com",
    url: siteUrl,
    jobTitle: "Software Engineer",
    github: "DeepakKumarKhatri",
  },

  /** Always-public navigation. Gated sections are added by lib/navigation. */
  nav: [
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
