import Link from "next/link";
import type { PostMeta } from "@/lib/posts";
import { formatDateShort, toISODate } from "@/lib/format";

/**
 * The archive list. Deliberately a list, not a grid of cards — it reads like
 * a table of contents in a book, which is the point. Each row gives the date
 * its own quiet column so titles line up and scan well.
 */
export function PostList({ posts }: { posts: PostMeta[] }) {
  return (
    <ul className="border-t border-line">
      {posts.map((post) => (
        <li key={post.slug} className="border-b border-line">
          <Link
            href={`/writing/${post.slug}`}
            className="group grid gap-x-8 gap-y-2 py-7 sm:grid-cols-[8rem_1fr]"
          >
            <div className="flex items-baseline gap-3 sm:flex-col sm:gap-1 sm:pt-1">
              <time dateTime={toISODate(post.date)} className="label">
                {formatDateShort(post.date)}
              </time>
              <span className="text-xs text-faint">
                {post.readingTime} min read
              </span>
            </div>

            <div className="space-y-1.5">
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
