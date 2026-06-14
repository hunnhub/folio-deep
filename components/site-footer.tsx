import Link from "next/link";
import { site } from "@/lib/site";

export function SiteFooter() {
  const now = new Date().getUTCFullYear();
  const years = now > site.startYear ? `${site.startYear}–${now}` : `${now}`;

  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-6 py-12 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="font-display text-lg text-ink">{site.name}</p>
          <p className="max-w-xs text-sm leading-relaxed text-muted">
            {site.tagline}
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:items-end">
          <ul className="flex flex-wrap items-center gap-5">
            {site.social.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="label transition-colors hover:text-ink"
                  rel="me noopener noreferrer"
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <Link
                href="/feed.xml"
                className="label transition-colors hover:text-ink"
              >
                RSS
              </Link>
            </li>
          </ul>
          <p className="text-xs text-faint">
            © {years} {site.name}. Set in Fraunces &amp; Newsreader.
          </p>
        </div>
      </div>
    </footer>
  );
}
