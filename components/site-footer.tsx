import Link from "next/link";
import { site } from "@/lib/site";
import { getPrimaryNav } from "@/lib/navigation";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { getProfile } from "@/lib/i18n/profile";
import { GermanFlag } from "./german-flag";
import { ConsentSettingsButton } from "./consent/consent-settings-button";
import { Monogram } from "./monogram";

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
    <footer className="mt-24 border-t border-line bg-surface/45 sm:mt-32">
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
        <div className="grid gap-8 border-b border-line py-12 sm:grid-cols-[1.35fr_0.9fr] sm:items-center sm:py-16">
          <div>
            <p className="label mb-3">{t.footer.available}</p>
            <h2 className="max-w-2xl text-balance font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl">
              {t.footer.pitch}
            </h2>
          </div>
          <div className="space-y-4 sm:justify-self-end">
            <a
              href={`mailto:${site.author.email}`}
              className="inline-flex w-full items-center justify-between gap-4 rounded-md border border-line-strong bg-paper px-4 py-3 font-display text-ink transition-colors hover:border-accent sm:w-72"
            >
              <span>{t.footer.cta}</span>
              <span aria-hidden className="text-accent">
                -&gt;
              </span>
            </a>
            <p className="max-w-xs text-sm leading-relaxed text-muted">
              <span className="inline-flex items-center gap-1.5 text-ink">
                <GermanFlag className="w-3.5" />
                {t.footer.based} {profile.location}.
              </span>{" "}
              {t.footer.basedRest}
            </p>
          </div>
        </div>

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
