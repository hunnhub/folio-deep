import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

/**
 * The global 404 sits directly under the bare root layout, so it brings the
 * site chrome along itself. Misses inside /learn render the guides 404 in
 * `app/learn/not-found.tsx` instead.
 */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col justify-center px-6 py-24">
          <p className="label mb-5">Error 404</p>
          <h1 className="max-w-xl text-balance font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
            This page wandered off the path.
          </h1>
          <p className="mt-5 max-w-md font-serif text-lg leading-relaxed text-muted">
            The link may be broken, or the page may have been moved. Nothing
            here is lost for long. Try the writing, or head back to the start.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 font-display text-lg text-ink"
            >
              <span className="border-b border-accent pb-0.5">Back home</span>
              <span
                aria-hidden
                className="text-accent transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
            <Link href="/writing" className="link text-muted">
              Browse the writing
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
