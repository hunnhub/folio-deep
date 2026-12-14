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
    "Deepak from Siegen",
    "Deepak from Universität Siegen",
  ],

  /** A short, specific line that sits under the name. Not marketing copy. */
  tagline:
    "Software engineer in Siegen, Germany, who learns how things work before building with them.",

  /** Used for meta descriptions and the home intro. Written, not generated-sounding. */
  description:
    "Deepak Kumar Khatri (Deepak Khatri) is a software engineer in Siegen, Germany, who builds software end to end: interfaces, services, data and AI. M.Sc. Computer Science at the University of Siegen.",

  /** Default social card language. German pages use `de_DE`; see lib/i18n. */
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

/**
 * The learn section publishes under its own masthead, "Deepak Guides", with
 * its own header, footer, and metadata. Identity lives here so the chrome,
 * page metadata, OG images, and structured data all say the same thing.
 */
export const guides = {
  name: "Deepak Guides",
  /** Where the guides live, used for canonical URLs and the brand link. */
  path: "/learn",
  tagline: "Learn one subject properly at a time",
  description:
    "Deepak Guides is the learning library of Deepak Kumar Khatri: free, structured guides that teach one subject at a time in plain language, with ordered lessons, exercises, and spaced review.",
} as const;

/** Build an absolute URL from a site-relative path. */
export function absoluteUrl(path = "/"): string {
  return new URL(path, site.url).toString();
}
