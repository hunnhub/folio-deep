import Link from "next/link";
import type { PostMeta } from "@/lib/posts";
import { formatDateShort, toISODate } from "@/lib/format";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";

/**
 * The archive list. Deliberately a list, not a grid of cards. It reads like
 * a table of contents in a book, which is the point. Each row gives the date
 * its own quiet column so titles line up and scan well.
 *
 * In German the dates and labels are German and the links stay inside /de,
 * while titles and summaries keep the essays' English (marked with `lang`).
 */
export function PostList({
  posts,
  locale = "en",
}: {
  posts: PostMeta[];
  locale?: Locale;
}) {
  const t = getDictionary(locale).post;

  return (
    <ul className="border-t border-line">
      {posts.map((post) => (
        <li key={post.slug} className="border-b border-line">
          <Link
            href={localizePath(`/writing/${post.slug}`, locale)}
            className="group grid gap-x-8 gap-y-2 py-7 sm:grid-cols-[8rem_1fr]"
          >
            <div className="flex items-baseline gap-3 sm:flex-col sm:gap-1 sm:pt-1">
              <time dateTime={toISODate(post.date)} className="label">
                {formatDateShort(post.date, locale)}
              </time>
              <span className="text-xs text-faint">
                {post.readingTime} {t.minRead}
              </span>
            </div>

            <div
              className="space-y-1.5"
              lang={locale === "en" ? undefined : "en"}
            >
              <h3 className="flex items-start gap-2 font-display text-xl font-medium leading-snug text-ink transition-colors group-hover:text-accent">
                <span className="text-balance">{post.title}</span>
                <span
                  aria-hidden
                  className="mt-1 translate-x-0 text-accent opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100"
                >
                  →
                </span>
              </h3>
              <p className="max-w-prose leading-relaxed text-muted">
                {post.description}
              </p>
              {post.tags.length > 0 && (
                <p className="label pt-1 text-faint">
                  {post.tags.join("  ·  ")}
                </p>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
