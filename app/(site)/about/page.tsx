import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { profile } from "@/lib/profile";
import { JsonLd } from "@/components/json-ld";
import {
  breadcrumbSchema,
  graph,
  profilePageSchema,
} from "@/lib/structured-data";

export const metadata: Metadata = {
  title: "About",
  description: `About ${site.author.name}, also known as Deepak Khatri: a software engineer from Pakistan, COMSATS University Islamabad CS graduate, and full-stack AI systems developer.`,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "profile",
    title: `About · ${site.name}`,
    description: `About ${site.author.name}, software engineer from Pakistan and COMSATS University Islamabad graduate.`,
    url: "/about",
  },
};

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={graph(
          profilePageSchema("/about"),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "About", path: "/about" },
          ]),
        )}
      />
      <div className="mx-auto max-w-3xl px-5 sm:px-6">
        <header className="border-b border-line py-14 sm:py-20">
          <p className="label mb-5">About</p>
          <h1 className="max-w-2xl text-balance font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
            I&rsquo;m {site.author.name}, a software engineer who builds across
            the whole stack and the AI on top of it.
          </h1>
        </header>

        <div className="max-w-2xl space-y-6 py-12 font-serif text-lg leading-relaxed text-ink sm:py-14">
          <p>
            For the last {profile.yearsExperience} I&rsquo;ve been shipping web
            products and AI-powered SaaS, working from {profile.location}. I
            studied computer science at COMSATS University Islamabad, and I use
            the fuller name Deepak Kumar Khatri here so my work is easier to
            distinguish from other Deepak Kumars. I like owning things end to
            end: sketching the architecture, designing the API, building the
            interface, and then living with it in production and making it
            faster. The work I&rsquo;m proudest of tends to be the kind real
            people use every day, from trading terminals to enterprise systems
            serving tens of thousands of users.
          </p>
          <p>
            I genuinely enjoy both halves of the stack. On the frontend I care
            about interfaces that feel fast and considered; on the backend I
            care about systems that stay calm under load. Lately a lot of my
            time goes into the layer between them, wiring large language models
            into real products with RAG pipelines, fine-tuning, and agents that
            do something useful rather than something flashy.
          </p>
          <p>
            The thread through all of it is that I love learning. New tooling,
            the internals of systems I depend on, and a steady stream of AI
            research papers that I try to actually understand rather than just
            bookmark. This site is where I write that learning down, partly to
            teach, mostly to make sure I really got it.
          </p>

          <h2 className="!mt-12 font-display text-2xl font-medium tracking-tight">
            What I&rsquo;m doing now
          </h2>
          <p>
            I&rsquo;m a {profile.experience[0].roles[0].role} at{" "}
            {profile.experience[0].company}, leading scalable systems for prop
            firm platforms and CRM products used by high-traffic businesses.
            Before that I led an AI engineering team for US clients, designing
            retrieval pipelines and fine-tuned models.{" "}
          </p>

          <h2 className="!mt-12 font-display text-2xl font-medium tracking-tight">
            What you&rsquo;ll find here
          </h2>
          <p>
            Long-form notes on the things I keep relearning: systems and
            networking, the internals of the languages I use, the craft of
            writing code that lasts, and what I take away from the AI papers
            worth reading. No listicles, no hot takes. Just the explanations I
            wish I&rsquo;d had.
          </p>

          <h2 className="!mt-12 font-display text-2xl font-medium tracking-tight">
            Elsewhere
          </h2>
          <p className="text-muted">
            The fastest way to reach me is{" "}
            <a href={`mailto:${site.author.email}`} className="link text-ink">
              email
            </a>
            . My code lives on{" "}
            <a
              href={`https://github.com/${site.author.github}`}
              className="link text-ink"
              rel="me noopener noreferrer"
            >
              GitHub
            </a>
            , and new essays go out over{" "}
            <Link href="/feed.xml" className="link text-ink">
              RSS
            </Link>
            .
          </p>

          <h2 className="!mt-12 font-display text-2xl font-medium tracking-tight">
            Colophon
          </h2>
          <p className="text-muted">
            Built with Next.js and React, styled by hand with Tailwind, and
            written in plain Markdown rendered at build time. Set in{" "}
            <span className="text-ink">Hanken Grotesk</span> for headings and
            reading, and <span className="text-ink">JetBrains Mono</span> for
            code. No analytics follow you here.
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
    </>
  );
}
