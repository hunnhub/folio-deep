import { MobileNav } from "./mobile-nav";
import Link from "next/link";
import { SearchLauncher } from "./search/search-launcher";
import { ThemeToggle } from "./theme-toggle";
import { LanguageSwitcher } from "./language-switcher";
import { Monogram } from "./monogram";
import { FolioNav, type FolioNavItem } from "./folio/folio-nav";
import { site } from "@/lib/site";
import { localizeHref, localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";

export function SiteHeader({ locale = "en" }: { locale?: Locale }) {
  const t = getDictionary(locale);
  const social = site.social.map((item) =>
    item.label === "Email" ? { ...item, label: t.footer.email } : item
  );
  const home = localizePath("/", locale);
  const writing = localizeHref("/writing", locale);
  const about = localizeHref("/about", locale);

  const nav: FolioNavItem[] = [
    { href: `${home}#work`, label: t.nav.work },
    { href: "/learn", label: t.nav.guides },
    { href: writing, label: t.nav.writing },
    { href: about, label: t.nav.about },
  ];

  return (
    <header className="folio-header">
      <div className="folio-wrap folio-header__row">
        <Link
          href={home}
          aria-label={`${site.name}, ${t.nav.homeLink}`}
          className="folio-brand"
        >
          <Monogram className="h-8 w-8 shrink-0" />
          <span className="truncate">{site.name}</span>
        </Link>

        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2">
          <div className="mr-4 hidden lg:block">
            <FolioNav items={nav} label={t.nav.primary} />
          </div>
          <SearchLauncher locale={locale} strings={t.search} compact />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher
              locale={locale}
              label={t.language.group}
              hints={{
                en: getDictionary("en").language.switchTo,
                de: getDictionary("de").language.switchTo,
              }}
            />
            <ThemeToggle labels={t.theme} />
          </div>
          <Link
            href={`${home}#contact`}
            className="folio-btn ml-1 hidden !h-10 !px-4 md:inline-flex"
          >
            {t.nav.contact}
          </Link>
          <MobileNav
            heading={t.nav.menu}
            items={[{ href: localizePath("/", locale), label: t.nav.home }, ...nav]}
            secondary={{ label: t.nav.connect, items: social }}
            labels={{ open: t.nav.openMenu, close: t.nav.closeMenu }}
          />
        </div>
      </div>
    </header>
  );
}
