import Link from "next/link";
import { getAllPosts, getPostsByTag, type PostMeta } from "@/lib/posts";
import { getYear } from "@/lib/format";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { countEssays, getDictionary } from "@/lib/i18n/dictionary";
import { PostList } from "@/components/post-list";
import { EnglishNote } from "@/components/english-note";

function groupByYear(posts: PostMeta[]): [number, PostMeta[]][] {
  const groups = new Map<number, PostMeta[]>();
  for (const post of posts) {
    const year = getYear(post.date);
    const bucket = groups.get(year);
    if (bucket) bucket.push(post);
    else groups.set(year, [post]);
  }
  return [...groups.entries()].sort((a, b) => b[0] - a[0]);
}

export function WritingView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).writing;
  const posts = getAllPosts();
  const years = groupByYear(posts);

  return (
    <div className="mx-auto max-w-5xl px-6">
      <header className="border-b border-line py-16 sm:py-20">
        <h1 className="font-display text-5xl font-medium tracking-tight">
          {t.title}
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-muted">
          {countEssays(posts.length, locale)}, {t.intro}
        </p>
        <EnglishNote text={t.inEnglish} className="mt-5" />
      </header>

      <div className="py-10">
        {years.map(([year, yearPosts]) => (
          <section key={year} className="pt-12 first:pt-2">
            <div className="mb-3 flex items-baseline gap-3">
              <h2 className="font-display text-3xl font-medium text-ink">
                {year}
              </h2>
              <span className="label">
                {countEssays(yearPosts.length, locale)}
              </span>
            </div>
            <PostList posts={yearPosts} locale={locale} />
          </section>
        ))}

        {posts.length === 0 && (
          <p className="border-t border-line py-10 text-muted">{t.empty}</p>
        )}
      </div>
    </div>
  );
}

export function TagView({
  tag,
  locale,
}: {
  /** The tag as written in the essays, not its slug. */
  tag: string;
  locale: Locale;
}) {
  const t = getDictionary(locale).writing;
  const posts = getPostsByTag(tag);

  return (
    <div className="mx-auto max-w-5xl px-6">
      <header className="border-b border-line py-16 sm:py-20">
        <Link
          href={localizePath("/writing", locale)}
          className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
        >
          <span aria-hidden>←</span> {t.allWriting}
        </Link>
        <h1 className="mt-6 font-display text-4xl font-medium tracking-tight sm:text-5xl">
          <span className="text-faint">#</span> {tag}
        </h1>
        <p className="mt-4 font-serif text-lg text-muted">
          {countEssays(posts.length, locale)} {t.onSubject}
        </p>
      </header>

      <div className="py-10">
        <PostList posts={posts} locale={locale} />
      </div>
    </div>
  );
}
