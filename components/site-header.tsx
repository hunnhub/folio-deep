import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-5 sm:px-6">
        <Wordmark />
        <nav
          aria-label="Primary"
          className="flex items-center gap-1 sm:gap-5"
        >
          <NavLinks />
          <span aria-hidden className="mx-1 hidden h-5 w-px bg-line sm:block" />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
