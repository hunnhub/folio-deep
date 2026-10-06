"use client";

import { usePathname } from "next/navigation";
import {
  counterpartPath,
  LOCALE_PARAM,
  localeInfo,
  locales,
  type Locale,
} from "@/lib/i18n/config";

/**
 * EN / DE, as a small segmented control beside the theme toggle.
 *
 * The other language is a plain link to the same page in that language with
 * `?lang=` attached. The proxy reads the parameter, remembers the choice in a
 * cookie, and redirects to the clean URL, so the switch works without
 * JavaScript and always lands on a fresh page: no router cache can replay an
 * earlier language redirect. Pages that exist only in English (an unknown
 * path, say) send the reader to that language's home page instead.
 */
export function LanguageSwitcher({
  locale,
  label,
  hints,
}: {
  locale: Locale;
  /** Accessible name of the group, e.g. "Language". */
  label: string;
  /** Tooltip per target language, written in that language. */
  hints: Record<Locale, string>;
}) {
  const pathname = usePathname();

  return (
    <div
      role="group"
      aria-label={label}
      className="flex h-9 shrink-0 items-center gap-0.5 rounded-full border border-line bg-surface/50 p-[3px]"
    >
      {locales.map((option) => {
        const info = localeInfo[option];
        const segment =
          "grid h-full min-w-[2.15rem] place-items-center rounded-full px-2 text-[0.66rem] font-semibold leading-none tracking-[0.1em] transition-colors duration-150";

        if (option === locale) {
          return (
            <span
              key={option}
              aria-current="true"
              title={info.name}
              className={`${segment} bg-paper text-ink shadow-[0_1px_2px_rgba(31,30,27,0.1)] ring-1 ring-line-strong`}
            >
              <span aria-hidden>{info.short}</span>
              <span className="sr-only">{info.name}</span>
            </span>
          );
        }

        return (
          <a
            key={option}
            href={`${counterpartPath(pathname, option)}?${LOCALE_PARAM}=${option}`}
            hrefLang={option}
            lang={option}
            title={hints[option]}
            aria-label={info.name}
            // Carry the reader's place on the page (#work, a heading) across.
            onClick={(event) => {
              if (window.location.hash) {
                event.currentTarget.hash = window.location.hash;
              }
            }}
            className={`${segment} text-faint hover:text-ink focus-visible:text-ink`}
          >
            <span aria-hidden>{info.short}</span>
          </a>
        );
      })}
    </div>
  );
}
