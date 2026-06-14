import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: `About ${site.author.name} — a ${site.author.jobTitle.toLowerCase()} who writes about building software with care.`,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "profile",
    title: `About — ${site.name}`,
    description: `About ${site.author.name}, ${site.author.jobTitle.toLowerCase()} and writer.`,
    url: "/about",
  },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-6">
      <header className="border-b border-line py-16 sm:py-20">
        <p className="label mb-5">About</p>
        <h1 className="max-w-2xl text-balance font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          I&rsquo;m {site.author.name} — an engineer who would rather explain a
          thing properly than quickly.
        </h1>
      </header>

      <div className="max-w-2xl space-y-6 py-14 font-serif text-lg leading-relaxed text-ink">
        <p>
          I build software for a living and write about it for everyone else.
          Most of what I publish here started as a note to myself — the
          explanation I wish I&rsquo;d had when a concept finally clicked, or the
          postmortem of a mistake I&rsquo;d rather not repeat. Putting those
          notes in order, in public, is how I make sure I actually understood
          them.
        </p>
        <p>
          My interests sit where the unglamorous parts of engineering live:
          the shape of a good abstraction, what happens when systems are put
          under load, the difference between code that passes review and code
          that survives five years of other people changing it. I&rsquo;m
          suspicious of advice that fits on a slide, and fond of the kind of
          understanding you can only get by reading the manual and then reading
          the source.
        </p>

        <h2 className="!mt-12 font-display text-2xl font-medium tracking-tight">
          What you&rsquo;ll find here
        </h2>
        <p>
          Essays, mostly long. Some are walkthroughs of ideas that are easy to
          use and hard to explain — the event loop, memory, type systems. Others
          are about the craft itself: how to read documentation, how to debug
          without flailing, how to write so the next person can follow. No
          newsletters-about-newsletters, no ten-tips listicles. Just the things
          I&rsquo;ve found worth the time.
        </p>

        <h2 className="!mt-12 font-display text-2xl font-medium tracking-tight">
          Elsewhere
        </h2>
        <p className="text-muted">
          The fastest way to reach me is{" "}
          <a href={`mailto:${site.author.email}`} className="link text-ink">
            email
          </a>
          . I&rsquo;m also on{" "}
          <a
            href={`https://github.com/${site.author.github}`}
            className="link text-ink"
            rel="me noopener noreferrer"
          >
            GitHub
          </a>{" "}
          and post occasionally on{" "}
          <a
            href={`https://twitter.com/${site.author.twitter.replace("@", "")}`}
            className="link text-ink"
            rel="me noopener noreferrer"
          >
            Twitter
          </a>
          . New essays go out over{" "}
          <Link href="/feed.xml" className="link text-ink">
            RSS
          </Link>
          .
        </p>

        <h2 className="!mt-12 font-display text-2xl font-medium tracking-tight">
          Colophon
        </h2>
        <p className="text-muted">
          This site is built with Next.js and React, styled by hand with
          Tailwind, and written in plain Markdown rendered at build time. It is
          set in <span className="text-ink">Fraunces</span> for display,{" "}
          <span className="text-ink">Newsreader</span> for reading, and{" "}
          <span className="text-ink">JetBrains Mono</span> for the technical
          details. No analytics follow you here.
        </p>

        <p className="!mt-12">
          <Link
            href="/writing"
            className="group inline-flex items-center gap-2 font-display text-ink"
          >
            <span className="border-b border-accent pb-0.5">
              Read the writing
            </span>
            <span
              aria-hidden
              className="text-accent transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
        </p>
      </div>
    </div>
  );
}
