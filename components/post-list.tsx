import Link from "next/link";
import type { PostMeta } from "@/lib/posts";
import { formatDateShort, toISODate } from "@/lib/format";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";

/**
 * The archive list. Deliberately a list, not a grid of cards: it reads like
 * a table of contents, big titles you can scan, the date in its own quiet
 * column at the end of the line.
 *
 * In German the dates and labels are German and the links stay inside /de,
 * while titles and summaries keep the essays' English (marked with `lang`).
 */
export function PostList({
  posts,
  locale = "en",
  tags = true,
}: {
  posts: PostMeta[];
  locale?: Locale;
  /** Whether to name each essay's subjects. */
  tags?: boolean;
}) {
  const t = getDictionary(locale).post;

  return (
    <ol className="border-b border-line-strong">
      {posts.map((post) => (
        <li key={post.slug}>
          <Link
            href={localizePath(`/writing/${post.slug}`, locale)}
            className="f-essay"
          >
            <div
              className="grid gap-2"
              lang={locale === "en" ? undefined : "en"}
            >
              <h3 className="f-essay__title">{post.title}</h3>
              <p className="max-w-[70ch] leading-relaxed text-muted">
                {post.description}
              </p>
              {tags && post.tags.length > 0 && (
                <p className="label text-faint">{post.tags.join(", ")}</p>
              )}
            </div>
            <p className="label f-essay__meta text-muted">
              <time dateTime={toISODate(post.date)}>
                {formatDateShort(post.date, locale)}
              </time>
              <span className="text-faint max-md:before:content-[',_'] md:block">
                {post.readingTime} {t.minRead}
              </span>
            </p>
          </Link>
        </li>
      ))}
    </ol>
  );
}
