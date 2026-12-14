import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getProfile } from "@/lib/i18n/profile";
import { ConsentSettingsButton } from "./consent/consent-settings-button";
import { CopyEmail } from "./folio/copy-email";

const linkClass = "text-muted transition-colors hover:text-ink";
export function SiteFooter({ locale = "en" }: { locale?: Locale }) {
  const t = getDictionary(locale);
  const profile = getProfile(locale);
  const now = new Date().getUTCFullYear();
  const years = now > site.startYear ? `${site.startYear}-${now}` : `${now}`;

  const home = localizePath("/", locale);
  const explore = [
    { href: home, label: t.nav.home },
    { href: `${home}#work`, label: t.nav.work },
    { href: "/learn", label: t.nav.guides },
    { href: localizePath("/writing", locale), label: t.nav.writing },
    { href: localizePath("/about", locale), label: t.nav.about },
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

      <div className="folio-wrap grid gap-12 border-t border-line pb-8 pt-12 sm:pt-16">
        <div className="grid grid-cols-2 gap-10 lg:grid-cols-[minmax(0,6fr)_repeat(3,minmax(0,2fr))]">
          <div className="col-span-2 max-w-sm lg:col-span-1">
            <p className="text-lg font-semibold">{site.name}</p>
            <p className="mt-2 leading-relaxed text-muted">{t.meta.tagline}</p>
          </div>

          <nav aria-label={t.footer.explore}>
            <p className="mb-3 font-semibold">{t.footer.explore}</p>
            <ul className="grid gap-2">
              {explore.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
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
