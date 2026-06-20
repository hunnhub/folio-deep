import { CourseNavButton } from "./course-nav-button";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5 sm:px-6">
        <div className="flex items-center gap-1.5">
          <CourseNavButton />
          <Wordmark />
        </div>
        <nav
          aria-label="Primary"
          className="flex items-center gap-1 sm:gap-4"
        >
          <NavLinks />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
