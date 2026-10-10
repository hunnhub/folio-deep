import Link from "next/link";
import { getAdjacentPosts, type Post } from "@/lib/posts";
import { renderMarkdown, collectHeadings } from "@/lib/markdown";
import { formatDate, toISODate } from "@/lib/format";
import { site } from "@/lib/site";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { TagList } from "@/components/tag-list";
import { TableOfContents } from "@/components/table-of-contents";
import { ReadingProgress } from "@/components/reading-progress";
import { CodeCopyEnhancer } from "@/components/code-copy";
import { CodeTabsEnhancer } from "@/components/code-tabs";
import { MermaidDiagrams } from "@/components/mermaid-diagrams";
import { ArticleMediaViewer } from "@/components/article-media-viewer";
import { ArticleHighlighter } from "@/components/article-highlighter";
import { JsonLd } from "@/components/json-ld";
import { EnglishNote } from "@/components/english-note";
import {
  blogPostingSchema,
  breadcrumbSchema,
  graph,
} from "@/lib/structured-data";

/**
 * One essay. In German the page around it (navigation, dates, sign-off) is
 * German while the essay keeps its English text, marked `lang="en"` so screen
 * readers and translation tools treat it as English.
 */
export async function PostView({
  post,
  locale,
}: {
  post: Post;
  locale: Locale;
}) {
  const t = getDictionary(locale).post;
  const { slug } = post;
  const html = await renderMarkdown(post.content);
  const headings = collectHeadings(post.content);
  const { newer, older } = getAdjacentPosts(slug);
  const writing = localizePath("/writing", locale);
  const essayLang = locale === "en" ? undefined : "en";

  return (
    <>
      <ReadingProgress />
      <JsonLd
        data={graph(
          blogPostingSchema(post),
          breadcrumbSchema([
            {
              name: getDictionary(locale).nav.home,
              path: localizePath("/", locale),
            },
            { name: getDictionary(locale).nav.writing, path: writing },
            { name: post.title, path: localizePath(`/writing/${slug}`, locale) },
          ])
        )}
      />

      <div className="mx-auto max-w-6xl px-6">
        <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_15rem] xl:gap-12">
          <article className="mx-auto w-full max-w-2xl py-14 xl:mx-0 xl:max-w-2xl xl:justify-self-center">
            <header>
              <Link
                href={writing}
                className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
              >
                <span aria-hidden>←</span> {t.back}
              </Link>

              {post.tags.length > 0 && (
                <TagList tags={post.tags} className="mt-6" locale={locale} />
              )}

              <h1
                lang={essayLang}
                className="mt-5 text-balance font-display text-[2.2rem] font-semibold leading-[1.08] tracking-tight sm:text-[2.9rem]"
              >
                {post.title}
              </h1>

              <p
                lang={essayLang}
                className="mt-5 text-balance font-serif text-xl leading-relaxed text-muted"
              >
                {post.description}
              </p>

              <div className="label mt-7 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="text-ink">
                  {t.by} {site.author.name}
                </span>
                <span aria-hidden className="text-faint">
                  /
                </span>
                <time dateTime={toISODate(post.date)}>
                  {formatDate(post.date, locale)}
                </time>
                <span aria-hidden className="text-faint">
                  /
                </span>
                <span>
                  {post.readingTime} {t.minRead}
                </span>
                {post.updated && (
                  <>
                    <span aria-hidden className="text-faint">
                      /
                    </span>
                    <span>
                      {t.updated} {formatDate(post.updated, locale)}
                    </span>
                  </>
                )}
              </div>

              <EnglishNote text={t.inEnglish} className="mt-5" />
            </header>

            <hr className="rule mt-10" />

            <div
              lang={essayLang}
              className="prose mt-12"
              dangerouslySetInnerHTML={{ __html: html }}
            />
            <CodeCopyEnhancer />
            <CodeTabsEnhancer />
            <MermaidDiagrams />
            <ArticleMediaViewer />
            <ArticleHighlighter storageKey={`writing/${slug}`} />

            {/* Sign-off */}
            <div className="mt-16 border-t border-line pt-8">
              <p className="font-serif text-muted">
                {t.thanks} {site.author.name}. {t.thanksMore}{" "}
                <Link href={writing} className="link">
                  {t.archive}
                </Link>{" "}
                {t.reachMe}{" "}
                <a href={`mailto:${site.author.email}`} className="link">
                  {t.email}
                </a>
                .
              </p>
            </div>

            {/* Prev / next */}
            {(newer || older) && (
              <nav
                aria-label={t.more}
                className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line sm:grid-cols-2"
              >
                {newer ? (
                  <Link
                    href={localizePath(`/writing/${newer.slug}`, locale)}
                    className="group bg-paper p-5 transition-colors hover:bg-surface"
                  >
                    <span className="label">← {t.newer}</span>
                    <span
                      lang={essayLang}
                      className="mt-2 block font-display text-lg leading-snug text-ink group-hover:text-accent"
                    >
                      {newer.title}
                    </span>
                  </Link>
                ) : (
                  <span aria-hidden />
                )}
                {older ? (
                  <Link
                    href={localizePath(`/writing/${older.slug}`, locale)}
                    className="group bg-paper p-5 text-right transition-colors hover:bg-surface"
                  >
                    <span className="label">{t.older} →</span>
                    <span
                      lang={essayLang}
                      className="mt-2 block font-display text-lg leading-snug text-ink group-hover:text-accent"
                    >
                      {older.title}
                    </span>
                  </Link>
                ) : (
                  <span aria-hidden />
                )}
              </nav>
            )}
          </article>

          <aside className="hidden xl:block">
            <div className="scrollbar-slim sticky top-20 max-h-[calc(100vh-7rem)] overflow-y-auto py-10 pr-2">
              <TableOfContents
                headings={headings}
                labels={{ title: t.onThisPage, nav: t.contents }}
              />
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
