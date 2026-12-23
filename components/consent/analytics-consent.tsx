"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { localizePath, splitLocale, type Locale } from "@/lib/i18n/config";
import {
  CONSENT_OPEN_EVENT,
  readConsent,
  subscribeConsent,
  writeConsent,
  type ConsentState,
} from "./consent-store";

/**
 * Google Analytics, strictly opt-in, as German law (§ 25 TDDDG, Art. 6(1)(a)
 * GDPR) requires for anything that is not necessary to run the site.
 *
 * Nothing from Google loads, and no cookie is set, until the reader presses
 * "Accept". Accept and Decline are the same size and weight on the first
 * layer, with no pre-ticked boxes and no "close" that counts as yes. The
 * choice can be changed at any time through the "Privacy settings" links,
 * and declining after accepting stops collection at once and removes the
 * Google cookies.
 */

const copy: Record<
  Locale,
  {
    kicker: string;
    title: string;
    body: string;
    policy: string;
    accept: string;
    decline: string;
  }
> = {
  en: {
    kicker: "Privacy",
    title: "May I measure visits?",
    body: "With your consent I use Google Analytics to see which pages are read. It sets cookies and sends usage data to Google, which may also process it in the USA. Nothing loads unless you agree, and you can change your mind at any time.",
    policy: "Privacy policy",
    accept: "Accept",
    decline: "Decline",
  },
  de: {
    kicker: "Datenschutz",
    title: "Darf ich Besuche messen?",
    body: "Mit Ihrer Einwilligung nutze ich Google Analytics, um zu sehen, welche Seiten gelesen werden. Dabei werden Cookies gesetzt und Nutzungsdaten an Google übermittelt, auch in die USA. Ohne Ihre Zustimmung wird nichts geladen, und Sie können Ihre Entscheidung jederzeit ändern.",
    policy: "Datenschutzerklärung",
    accept: "Zustimmen",
    decline: "Ablehnen",
  },
};

const pendingOnServer = () => "pending" as const;

function disableAnalytics(measurementId: string) {
  // gtag honours this flag immediately, including for later route changes.
  (window as unknown as Record<string, boolean>)[
    `ga-disable-${measurementId}`
  ] = true;

  // Remove the cookies Google set, wherever it scoped them.
  const host = window.location.hostname;
  const domains = [
    "",
    host,
    `.${host}`,
    `.${host.split(".").slice(-2).join(".")}`,
  ];
  for (const entry of document.cookie.split("; ")) {
    const name = entry.split("=")[0];
    if (name !== "_ga" && name !== "_gid" && !name.startsWith("_ga_")) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${
        domain ? `; domain=${domain}` : ""
      }`;
    }
  }
}

function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window['ga-disable-${measurementId}'] = false;
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${measurementId}');
        `}
      </Script>
    </>
  );
}

export function AnalyticsConsent({ measurementId }: { measurementId: string }) {
  const consent: ConsentState | "pending" = useSyncExternalStore(
    subscribeConsent,
    readConsent,
    pendingOnServer
  );
  const [reopened, setReopened] = useState(false);
  const firstButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const locale = splitLocale(pathname).locale;
  const t = copy[locale];

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open);
  }, []);

  // Reopened from a settings link: put keyboard focus on the choices.
  useEffect(() => {
    if (reopened) firstButton.current?.focus();
  }, [reopened]);

  function decide(value: "granted" | "denied") {
    if (value === "denied") disableAnalytics(measurementId);
    else {
      (window as unknown as Record<string, boolean>)[
        `ga-disable-${measurementId}`
      ] = false;
    }
    writeConsent(value);
    setReopened(false);
  }

  // Leave the initial opt-in prompt until the reader returns from a game or an
  // exam, which fill the screen. Unset consent continues to load no analytics;
  // explicit settings still open.
  const immersed =
    pathname === "/learn/oop-java/play" || /^\/learn\/.+\/exercise$/.test(pathname);
  const showBanner = (consent === "unset" && !immersed) || (consent !== "pending" && reopened);
  const button =
    "inline-flex h-10 flex-1 items-center justify-center rounded-md border border-line-strong bg-paper px-4 font-display text-[0.92rem] text-ink transition-colors hover:border-ink focus-visible:border-ink";

  return (
    <>
      {consent === "granted" && <GoogleAnalytics measurementId={measurementId} />}

      {showBanner && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="consent-title"
          aria-describedby="consent-body"
          lang={locale}
          className="fixed inset-x-3 bottom-3 z-[60] sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-[24.5rem]"
        >
          <div className="rounded-xl border border-line-strong bg-paper p-5 shadow-[0_18px_50px_rgba(31,30,27,0.16)]">
            <p className="label mb-2 text-[0.62rem] text-faint">{t.kicker}</p>
            <h2
              id="consent-title"
              className="font-display text-lg font-medium leading-snug text-ink"
            >
              {t.title}
            </h2>
            <p
              id="consent-body"
              className="mt-2 text-[0.88rem] leading-relaxed text-muted"
            >
              {t.body}{" "}
              <Link
                href={localizePath("/privacy", locale)}
                className="link text-ink"
              >
                {t.policy}
              </Link>
              .
            </p>
            <div className="mt-4 flex gap-2.5">
              <button
                ref={firstButton}
                type="button"
                onClick={() => decide("denied")}
                className={button}
              >
                {t.decline}
              </button>
              <button
                type="button"
                onClick={() => decide("granted")}
                className={button}
              >
                {t.accept}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
