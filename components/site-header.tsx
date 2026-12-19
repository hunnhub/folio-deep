import Link from "next/link";
import { SearchLauncher } from "./search/search-launcher";
import { ThemeToggle } from "./theme-toggle";
import { LanguageSwitcher } from "./language-switcher";
import { Monogram } from "./monogram";
import { FolioNav, type FolioNavItem } from "./folio/folio-nav";
import { FolioMenu, type FolioMenuItem } from "./folio/folio-menu";
import { site } from "@/lib/site";
import { localizeHref, localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";

/**
 * The portfolio masthead: the mark and name, four links, the tools (search,
 * language, theme) and the way to the contact block. On the home page it is
 * see-through until the hero has scrolled past (app/folio.css).
 *
 * Below `lg` the bar keeps only the name, search and a "Menu" button; the
 * links, contact, language and theme all live in the full-screen menu.
 */
export function SiteHeader({ locale = "en" }: { locale?: Locale }) {
  const t = getDictionary(locale);
  const home = localizePath("/", locale);
  const writing = localizeHref("/writing", locale);
  const about = localizeHref("/about", locale);
  const github = `https://github.com/${site.author.github}`;

  const nav: FolioNavItem[] = [
    { href: `${home}#work`, label: t.nav.work },
    { href: "/learn", label: t.nav.guides },
    { href: writing, label: t.nav.writing },
    { href: about, label: t.nav.about },
  ];
  const menu: FolioMenuItem[] = [
    ...nav,
    { href: `${home}#contact`, label: t.nav.contact, accent: true },
  ];

  const language = (
    <LanguageSwitcher
      locale={locale}
      label={t.language.group}
      hints={{
        en: getDictionary("en").language.switchTo,
        de: getDictionary("de").language.switchTo,
      }}
    />
  );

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
          <div className="hidden lg:contents">
            {language}
            <ThemeToggle labels={t.theme} animate />
          </div>
          <Link
            href={`${home}#contact`}
            className="folio-btn ml-1 hidden !h-10 !px-4 md:inline-flex"
          >
            {t.nav.contact}
          </Link>
          <FolioMenu
            items={menu}
            home={home}
            brand={site.name}
            labels={{
              menu: t.nav.menu,
              open: t.nav.openMenu,
              close: t.nav.close,
              closeMenu: t.nav.closeMenu,
              primary: t.nav.primary,
              homeLink: t.nav.homeLink,
            }}
            foot={
              <>
                <div className="f-menu__contact">
                  <p className="text-muted">{t.footer.available}</p>
                  <a href={`mailto:${site.author.email}`} className="f-menu__mail">
                    {site.author.email}
                  </a>
                  <a
                    href={github}
                    rel="me noopener noreferrer"
                    className="text-muted underline decoration-line-strong underline-offset-4 hover:text-ink"
                  >
                    GitHub
                  </a>
                </div>
                <div className="f-menu__tools">
                  {language}
                  <ThemeToggle labels={t.theme} animate />
                </div>
              </>
            }
          />
        </div>
      </div>
    </header>
  );
}
