import Link from "next/link";

/**
 * The guides 404, rendered inside the Deepak Guides chrome. Private courses
 * resolve here in production, so the copy allows for pages that exist but
 * are not published yet.
 */
export default function LearnNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col justify-center px-6 py-24">
      <p className="label mb-5">Error 404</p>
      <h1 className="max-w-xl text-balance font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
        No guide lives at this address.
      </h1>
      <p className="mt-5 max-w-md font-serif text-lg leading-relaxed text-muted">
        The link may be broken, or this guide may still be private while it is
        being written. The published guides are all on the shelf.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
        <Link
          href="/learn"
          className="group inline-flex items-center gap-2 font-display text-lg text-ink"
        >
          <span className="border-b border-accent pb-0.5">All guides</span>
          <span
            aria-hidden
            className="text-accent transition-transform duration-200 group-hover:translate-x-1"
          >
            →
          </span>
        </Link>
        <Link href="/" className="link text-muted">
          Back to the main site
        </Link>
      </div>
    </div>
  );
}
