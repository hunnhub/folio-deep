import Link from "next/link";
import { site } from "@/lib/site";
import { profile } from "@/lib/profile";
import { getPrimaryNav } from "@/lib/navigation";
import { Monogram } from "./monogram";

export function SiteFooter() {
  const now = new Date().getUTCFullYear();
  const years = now > site.startYear ? `${site.startYear}–${now}` : `${now}`;

  const navigate = [{ href: "/", label: "Home" }, ...getPrimaryNav()];
  const elsewhere = [
    ...site.social,
    { href: "/feed.xml", label: "RSS" },
    { href: profile.resumeUrl, label: "Resume" },
  ];

  return (
    <footer className="mt-24 border-t border-line sm:mt-32">
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
        {/* Contact call to action */}
        <div className="grid gap-6 border-b border-line py-12 sm:grid-cols-[1fr_auto] sm:items-end sm:py-16">
          <div>
            <p className="label mb-3">Get in touch</p>
            <h2 className="max-w-md text-balance font-display text-2xl font-medium tracking-tight sm:text-[1.9rem]">
              Have something to build, or just want to talk shop?
            </h2>
          </div>
          <a
            href={`mailto:${site.author.email}`}
            className="group inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <span className="border-b border-accent pb-0.5 font-display text-lg text-ink">
              Start a conversation
            </span>
            <span
              aria-hidden
              className="text-accent transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </a>
        </div>

        {/* Columns */}
        <div className="grid gap-10 py-12 sm:grid-cols-[1.6fr_1fr_1fr]">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Monogram className="h-7 w-7" />
              <span className="font-display text-lg text-ink">{site.name}</span>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-muted">
              {site.tagline}
            </p>
            <p className="label text-faint">{profile.location}</p>
          </div>

          <nav aria-label="Footer">
            <p className="label mb-4">Navigate</p>
            <ul className="space-y-2.5 text-sm text-muted">
              {navigate.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="label mb-4">Elsewhere</p>
            <ul className="space-y-2.5 text-sm text-muted">
              {elsewhere.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="transition-colors hover:text-ink"
                    rel="me noopener noreferrer"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Baseline */}
        <div className="flex flex-col gap-2 border-t border-line py-7 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {years} {site.name}. All rights reserved.
          </p>
          <p>
            Designed &amp; built by hand. Set in Hanken Grotesk &amp; JetBrains
            Mono.
          </p>
        </div>
      </div>
    </footer>
  );
}
