import { site } from "./site";

/**
 * Everything the legal pages (Impressum and privacy policy) state about the
 * site's operator, in one place.
 *
 * German law (§ 5 DDG, § 18 Abs. 2 MStV) requires a full postal address at
 * which legal documents can be served: street and house number, postcode,
 * city. A P.O. box does not count. A paid "c/o" Impressum address service is
 * a legitimate alternative to a home address.
 *
 * While `address` is null, the Impressum shows a warning in development and
 * on preview deployments, and a Vercel production build fails on purpose
 * (see `requireLegalAddress`), so an incomplete Impressum never goes live.
 */

export type PostalAddress = {
  /** Street and house number, e.g. "Musterstraße 1". Add a c/o line if used. */
  street: string;
  /** Optional extra line: c/o name, apartment, or dorm room. */
  extra?: string;
  postalCode: string;
  city: string;
  country: { en: string; de: string };
};

export const legal = {
  name: site.author.name,
  address: null as PostalAddress | null,
  email: site.author.email,
  /**
   * Optional but recommended. The Impressum needs a second fast way to reach
   * the operator besides email; a phone number is the usual one.
   */
  phone: null as string | null,

  /** Date the legal texts were last revised (ISO). */
  updated: "2026-10-07",

  analytics: {
    /** Google Analytics 4 measurement ID. Loaded only after consent. */
    measurementId: "G-4RCDBFYZDB",
    /**
     * Event data retention as set in the GA4 property (Admin, Data
     * collection and modification, Data retention). Keep in sync.
     */
    retention: { en: "2 months", de: "2 Monate" },
  },

  /** The data protection authority responsible for an operator in NRW. */
  authority: {
    name: "Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen",
    street: "Kavalleriestraße 2–4",
    city: "40213 Düsseldorf",
    url: "https://www.ldi.nrw.de/",
  },
};

/**
 * Fails a Vercel production build while the postal address is missing, so
 * the site cannot go live with an incomplete Impressum. Local builds and
 * preview deployments only warn.
 */
export function requireLegalAddress(): PostalAddress | null {
  if (legal.address) return legal.address;

  const message =
    "Impressum: legal.address in lib/legal.ts is empty. German law requires a postal address for service (§ 5 DDG).";
  if (process.env.VERCEL_ENV === "production") {
    throw new Error(`${message} Fill it in before deploying to production.`);
  }
  console.warn(`⚠ ${message}`);
  return null;
}
