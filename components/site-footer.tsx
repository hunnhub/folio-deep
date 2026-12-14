import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";
import { getPrimaryNav } from "@/lib/navigation";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getProfile } from "@/lib/i18n/profile";
import { ConsentSettingsButton } from "./consent/consent-settings-button";
import { Monogram } from "./monogram";
import { CopyEmail } from "./folio/copy-email";

export function SiteFooter({ locale = "en" }: { locale?: Locale }) {
  const t = getDictionary(locale);
  const profile = getProfile(locale);
  const now = new Date().getUTCFullYear();
  const years = now > site.startYear ? `${site.startYear}-${now}` : `${now}`;

  const navigate = [
    { href: localizePath("/", locale), label: t.nav.home },
    ...getPrimaryNav(locale),
  ];
  const elsewhere = [
    ...site.social.map((item) =>
      item.label === "Email" ? { ...item, label: t.footer.email } : item
    ),
    { href: "/agent.md", label: t.footer.agentMarkdown },
    { href: "/llms.txt", label: "llms.txt" },
    { href: "/feed.xml", label: "RSS" },
  ];

  return (
    <footer className="folio-stage">
      <section
        id="contact"
        aria-labelledby="contact-title"
        className="f-split scroll-mt-14"
      >
        <div className="f-split__text f-contact__text">
          <h2 id="contact-title" className="f-contact__title">
            {t.footer.pitch}
          </h2>
          <p className="f-prose">
            {t.footer.based} {profile.location}. {t.footer.basedRest}
          </p>
          <a href={`mailto:${site.author.email}`} className="f-contact__mail">
            {site.author.email}
          </a>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${site.author.email}`}
              className="folio-btn folio-btn--signal"
            >
              {t.footer.cta}
            </a>
            <CopyEmail
              email={site.author.email}
              labels={{ copy: t.footer.copy, copied: t.footer.copied }}
            />
          </div>
        </div>
        <div className="f-split__photo">
          <Image
            src="/photos/deepak-at-night.webp"
            alt={`${t.home.portrait} ${site.name}`}
            fill
            sizes="(min-width: 1024px) 42vw, 100vw"
          />
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
        <div className="grid gap-10 py-10 sm:grid-cols-[1.4fr_1fr_1fr] sm:py-12">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <Monogram className="h-9 w-9" />
              <div>
                <p className="font-display text-lg font-medium text-ink">
                  {site.name}
                </p>
                <p className="label text-faint">{profile.role}</p>
              </div>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {t.meta.tagline}
            </p>
          </div>

          <nav aria-label={t.footer.explore}>
            <p className="label mb-4">{t.footer.explore}</p>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-2.5 text-sm text-muted sm:grid-cols-1">
              {navigate.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="label mb-4">{t.footer.connect}</p>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-2.5 text-sm text-muted sm:grid-cols-1">
              {elsewhere.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="transition-colors hover:text-ink"
                    rel="me noopener noreferrer"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-line py-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p>
              &copy; {years} {site.name}. {t.footer.rights}
            </p>
            <p>{t.footer.colophon}</p>
          </div>
          <nav aria-label={t.footer.legal}>
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-muted">
              <li>
                <Link
                  href={localizePath("/imprint", locale)}
                  className="transition-colors hover:text-ink"
                >
                  {t.footer.imprint}
                </Link>
              </li>
              <li>
                <Link
                  href={localizePath("/privacy", locale)}
                  className="transition-colors hover:text-ink"
                >
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <ConsentSettingsButton
                  label={t.footer.privacySettings}
                  className="cursor-pointer transition-colors hover:text-ink"
                />
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
