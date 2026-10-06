import { NavLinks } from "./nav-links";
import { MobileNav } from "./mobile-nav";
import { SearchLauncher } from "./search/search-launcher";
import { ThemeToggle } from "./theme-toggle";
import { LanguageSwitcher } from "./language-switcher";
import { Wordmark } from "./wordmark";
import { getPrimaryNav } from "@/lib/navigation";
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

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5 sm:px-6">
        <div className="flex items-center gap-1.5">
          <Wordmark locale={locale} />
        </div>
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
