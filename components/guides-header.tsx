import Link from "next/link";
import { NavLinks } from "./nav-links";
import { SearchLauncher } from "./search/search-launcher";
import { ThemeToggle } from "./theme-toggle";
import { Monogram } from "./monogram";
import { guides } from "@/lib/site";

/**
 * The Deepak Guides masthead: same bones as the site header so the two feel
 * related, but its own brand and navigation. The wordmark leads back to the
 * guides index, not the portfolio; a single quiet link returns to the main
 * site. On a lesson (depth 3) the nav steps aside, as on essays.
 */
export function GuidesHeader() {
  const nav = [
    { href: "/learn", label: "All guides" },
    { href: "/", label: "Main site" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5 sm:px-6">
        <Link
          href={guides.path}
          aria-label={`${guides.name}, all guides`}
          className="group inline-flex items-center gap-2.5"
        >
          <Monogram className="h-8 w-8 shrink-0 transition-transform duration-300 ease-out group-hover:-rotate-6" />
          <span className="font-display text-[1.15rem] font-medium leading-none tracking-tight text-ink">
            Deepak{" "}
            <span className="text-accent">Guides</span>
          </span>
        </Link>
        <nav aria-label="Guides" className="flex items-center gap-1 sm:gap-4">
          <NavLinks
            items={nav}
            readingRoutes={[{ segment: "learn", depth: 3 }]}
          />
          <SearchLauncher />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
