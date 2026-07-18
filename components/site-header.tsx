import { NavLinks } from "./nav-links";
import { MobileNav } from "./mobile-nav";
import { SearchLauncher } from "./search/search-launcher";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";
import { getPrimaryNav } from "@/lib/navigation";
import { site } from "@/lib/site";

export function SiteHeader() {
  const nav = getPrimaryNav();
  const readingRoutes = [{ segment: "writing", depth: 2 }];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5 sm:px-6">
        <div className="flex items-center gap-1.5">
          <Wordmark />
        </div>
        <nav
          aria-label="Primary"
          className="flex items-center gap-1.5 sm:gap-4"
        >
          <div className="hidden items-center sm:flex sm:gap-4">
            <NavLinks items={nav} readingRoutes={readingRoutes} />
          </div>
          <SearchLauncher />
          <ThemeToggle />
          <MobileNav
            heading="Menu"
            items={[{ href: "/", label: "Home" }, ...nav]}
            secondary={{ label: "Connect", items: [...site.social] }}
          />
        </nav>
      </div>
    </header>
  );
}
