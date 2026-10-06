import Link from "next/link";
import { guides, site } from "@/lib/site";
import { getAllCourses } from "@/lib/courses";
import { Monogram } from "./monogram";
import { ConsentSettingsButton } from "./consent/consent-settings-button";

/**
 * The Deepak Guides footer: the guide shelf itself, a way back to the main
 * site, and the shared copyright line. Lists whatever courses are visible in
 * the current environment, so private drafts appear here in development and
 * stay out of production.
 */
export function GuidesFooter() {
  const now = new Date().getUTCFullYear();
  const years = now > site.startYear ? `${site.startYear}-${now}` : `${now}`;
  const courses = getAllCourses();

  const mainSite = [
    { href: "/", label: "Home" },
    { href: "/writing", label: "Writing" },
    { href: "/about", label: "About" },
  ];

  return (
    <footer className="mt-24 border-t border-line bg-surface/45 sm:mt-32">
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
        <div className="grid gap-10 py-12 sm:grid-cols-[1.4fr_1fr_1fr] sm:py-14">
          <div>
            <Link
              href={guides.path}
              className="mb-4 inline-flex items-center gap-3"
            >
              <Monogram className="h-9 w-9" />
              <span>
                <span className="block font-display text-lg font-medium text-ink">
                  {guides.name}
                </span>
                <span className="label text-faint">{guides.tagline}</span>
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              Free, structured guides written and maintained by{" "}
              {site.author.name}. Work through one in order; your progress is
              saved privately on your device.
            </p>
          </div>

          <nav aria-label="Guides">
            <p className="label mb-4">Guides</p>
            <ul className="space-y-2.5 text-sm text-muted">
              {courses.map((course) => (
                <li key={course.slug}>
                  <Link
                    href={`/learn/${course.slug}`}
                    className="transition-colors hover:text-ink"
                  >
                    {course.title}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={guides.path}
                  className="transition-colors hover:text-ink"
                >
                  All guides
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Main site">
            <p className="label mb-4">More from Deepak</p>
            <ul className="space-y-2.5 text-sm text-muted">
              {mainSite.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={`https://github.com/${site.author.github}`}
                  className="transition-colors hover:text-ink"
                  rel="me noopener noreferrer"
                >
                  GitHub
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="flex flex-col gap-4 border-t border-line py-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p>
              &copy; {years} {site.name}. All rights reserved.
            </p>
            <p>
              {guides.name} is part of{" "}
              <Link href="/" className="transition-colors hover:text-ink">
                {site.name}&apos;s site
              </Link>
              .
            </p>
          </div>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-muted">
              <li>
                <Link href="/imprint" className="transition-colors hover:text-ink">
                  Imprint
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="transition-colors hover:text-ink">
                  Privacy
                </Link>
              </li>
              <li>
                <ConsentSettingsButton
                  label="Privacy settings"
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
