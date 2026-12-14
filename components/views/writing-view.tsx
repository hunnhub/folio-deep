import Link from "next/link";
import type { ReactNode } from "react";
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

/** The top of both lists: what it is, then one line about it. */
function ListHead({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <header className="grid gap-6 pb-[clamp(2.5rem,5vw,4.5rem)] pt-[clamp(3rem,7vw,6.5rem)]">
      <h1 className="text-[clamp(3rem,8vw,7rem)] font-semibold leading-[0.95] !tracking-[-0.045em]">
        {title}
      </h1>
      {children}
    </header>
  );
}

export function WritingView({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).writing;
  const posts = getAllPosts();
  const years = groupByYear(posts);

  return (
    <div className="folio-wrap">
      <ListHead title={t.title}>
        <p className="f-prose">
          {countEssays(posts.length, locale)}, {t.intro}
        </p>
        <EnglishNote text={t.inEnglish} />
      </ListHead>

      <div className="grid gap-16 pb-[clamp(4rem,9vw,8rem)]">
        {years.map(([year, yearPosts]) => (
          <section
            key={year}
            aria-labelledby={`year-${year}`}
            className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,10fr)] lg:gap-10"
          >
            <h2
              id={`year-${year}`}
              className="text-2xl font-semibold lg:sticky lg:top-24 lg:self-start lg:pt-7"
            >
              {year}
            </h2>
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
