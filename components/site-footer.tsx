import Link from "next/link";
import { site } from "@/lib/site";
import { profile } from "@/lib/profile";
import { getPrimaryNav } from "@/lib/navigation";
import { Monogram } from "./monogram";

export function SiteFooter() {
  const now = new Date().getUTCFullYear();
  const years = now > site.startYear ? `${site.startYear}-${now}` : `${now}`;

  const navigate = [{ href: "/", label: "Home" }, ...getPrimaryNav()];
  const elsewhere = [
    ...site.social,
    { href: "/agent.md", label: "Agent Markdown" },
    { href: "/llms.txt", label: "llms.txt" },
    { href: "/feed.xml", label: "RSS" },
    { href: profile.resumeUrl, label: "Resume" },
  ];

  return (
    <footer className="mt-24 border-t border-line bg-surface/45 sm:mt-32">
      <div className="mx-auto max-w-5xl px-5 sm:px-6">
        <div className="grid gap-8 border-b border-line py-12 sm:grid-cols-[1.35fr_0.9fr] sm:items-center sm:py-16">
          <div>
            <p className="label mb-3">Available for select work</p>
            <h2 className="max-w-2xl text-balance font-display text-3xl font-medium leading-tight tracking-tight text-ink sm:text-4xl">
              Building a product, AI workflow, or engineering system that needs
              a careful pair of hands?
            </h2>
          </div>
          <div className="space-y-4 sm:justify-self-end">
            <a
              href={`mailto:${site.author.email}`}
              className="inline-flex w-full items-center justify-between gap-4 rounded-md border border-line-strong bg-paper px-4 py-3 font-display text-ink transition-colors hover:border-accent sm:w-72"
            >
              <span>Start a conversation</span>
              <span aria-hidden className="text-accent">
                -&gt;
              </span>
            </a>
            <p className="max-w-xs text-sm leading-relaxed text-muted">
              Based in {profile.location}. Working across full-stack products,
              AI systems, and production delivery.
            </p>
          </div>
        </div>

        <div className="grid gap-10 py-10 sm:grid-cols-[1.4fr_1fr_1fr] sm:py-12">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <Monogram className="h-9 w-9" />
              <div>
                <p className="font-display text-lg font-medium text-ink">
                  {site.name}
                </p>
                <p className="label text-faint">{profile.role}</p>
              </div>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {site.tagline}
            </p>
          </div>

          <nav aria-label="Footer">
            <p className="label mb-4">Explore</p>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-2.5 text-sm text-muted sm:grid-cols-1">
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
            <p className="label mb-4">Connect</p>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-2.5 text-sm text-muted sm:grid-cols-1">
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

        <div className="flex flex-col gap-2 border-t border-line py-6 text-xs text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {years} {site.name}. All rights reserved.
          </p>
          <p>Next.js, Markdown, and a stubborn preference for fast pages.</p>
        </div>
      </div>
    </footer>
  );
}
