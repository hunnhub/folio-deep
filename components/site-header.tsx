import { NavLinks } from "./nav-links";
import { MobileNav } from "./mobile-nav";
import Link from "next/link";
import { SearchLauncher } from "./search/search-launcher";
import { ThemeToggle } from "./theme-toggle";
import { LanguageSwitcher } from "./language-switcher";
import { getPrimaryNav } from "@/lib/navigation";
import { Monogram } from "./monogram";
import { site } from "@/lib/site";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";

export function SiteHeader({ locale = "en" }: { locale?: Locale }) {
  const t = getDictionary(locale);
  const nav = getPrimaryNav(locale);
  const readingRoutes = [{ segment: "writing", depth: 2 }];
  const social = site.social.map((item) =>
    item.label === "Email" ? { ...item, label: t.footer.email } : item
  );
  const home = localizePath("/", locale);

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

        <nav
          aria-label={t.nav.primary}
          className="flex items-center gap-1.5 sm:gap-4"
        >
          <div className="hidden items-center sm:flex sm:gap-4">
            <NavLinks items={nav} readingRoutes={readingRoutes} />
          </div>
          <SearchLauncher locale={locale} strings={t.search} />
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
          <MobileNav
            heading={t.nav.menu}
            items={[{ href: localizePath("/", locale), label: t.nav.home }, ...nav]}
            secondary={{ label: t.nav.connect, items: social }}
            labels={{ open: t.nav.openMenu, close: t.nav.closeMenu }}
          />
        </nav>
      </div>
    </header>
  );
}
