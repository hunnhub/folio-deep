import type { Metadata } from "next";
import Link from "next/link";
import { canViewPrivateCourses } from "@/lib/learn-access";
import { isLearnAccessConfigured } from "@/lib/learn-access-core";

export const metadata: Metadata = {
  title: "Private guide access",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ error?: string | string[] }>;
};

export default async function UnlockLearnPage({ searchParams }: Props) {
  const [{ error }, hasAccess] = await Promise.all([
    searchParams,
    canViewPrivateCourses(),
  ]);
  const configured = isLearnAccessConfigured();
  const errorCode = Array.isArray(error) ? error[0] : error;

  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-xl items-center px-5 py-16 sm:px-6">
      <section className="w-full rounded-2xl border border-line bg-surface/30 p-6 sm:p-8">
        <p className="label text-accent">Private preview</p>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          Open the private shelf
        </h1>
        <p className="mt-4 leading-relaxed text-muted">
          Enter the private guide secret. It is checked on the server and is
          never stored in your browser; only a secure access cookie is kept.
        </p>

        {!configured ? (
          <div
            className="mt-6 rounded-lg border border-accent/30 bg-accent/5 p-4 text-sm leading-relaxed text-muted"
            role="alert"
          >
            Private access is not configured on this deployment. Add a
            non-empty <code className="font-mono text-ink">LEARN_SECRET</code>{" "}
            to the Production environment and redeploy.
          </div>
        ) : hasAccess ? (
          <div className="mt-7">
            <p className="rounded-lg border border-line-strong bg-paper p-4 text-sm text-muted">
              Private guides are already unlocked in this browser.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/learn"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-ink px-5 text-sm font-semibold text-paper transition-opacity hover:opacity-85"
              >
                View all guides
              </Link>
              <form action="/learn/lock" method="post">
                <button
                  type="submit"
                  className="min-h-11 rounded-lg border border-line-strong bg-paper px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface"
                >
                  Lock private guides
                </button>
              </form>
            </div>
          </div>
        ) : (
          <form action="/learn/unlock/access" method="post" className="mt-7">
            <label htmlFor="learn-secret" className="label block text-ink">
              Access secret
            </label>
            <input
              id="learn-secret"
              name="secret"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
              aria-describedby={errorCode ? "learn-secret-error" : undefined}
              className="mt-2 min-h-12 w-full rounded-lg border border-line-strong bg-paper px-4 text-ink outline-none transition-colors placeholder:text-faint focus:border-accent"
              placeholder="Enter your secret"
            />
            {errorCode && (
              <p
                id="learn-secret-error"
                className="mt-3 text-sm text-accent"
                role="alert"
              >
                {errorCode === "unconfigured"
                  ? "Private access is not configured on this deployment."
                  : "That secret did not match."}
              </p>
            )}
            <button
              type="submit"
              className="mt-5 min-h-12 w-full rounded-lg bg-ink px-5 text-sm font-semibold text-paper transition-opacity hover:opacity-85"
            >
              Unlock private guides
            </button>
          </form>
        )}

        <Link href="/learn" className="link mt-7 inline-block text-sm text-muted">
          Back to the public shelf
        </Link>
      </section>
    </div>
  );
}
