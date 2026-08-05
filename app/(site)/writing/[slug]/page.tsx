import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllSlugs,
  getPostBySlug,
  getAdjacentPosts,
} from "@/lib/posts";
import { renderMarkdown, collectHeadings } from "@/lib/markdown";
import { formatDate, toISODate } from "@/lib/format";
import { site } from "@/lib/site";
import { TagList } from "@/components/tag-list";
import { TableOfContents } from "@/components/table-of-contents";
import { ReadingProgress } from "@/components/reading-progress";
import { CodeCopyEnhancer } from "@/components/code-copy";
import { MermaidDiagrams } from "@/components/mermaid-diagrams";
import { ArticleMediaViewer } from "@/components/article-media-viewer";
import { ArticleHighlighter } from "@/components/article-highlighter";
import { JsonLd } from "@/components/json-ld";
import {
  blogPostingSchema,
  breadcrumbSchema,
  graph,
} from "@/lib/structured-data";

export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};

  const url = `/writing/${slug}`;
  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url,
      siteName: site.name,
      publishedTime: toISODate(post.date),
      modifiedTime: toISODate(post.updated ?? post.date),
      authors: [site.author.name],
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const html = await renderMarkdown(post.content);
  const headings = collectHeadings(post.content);
  const { newer, older } = getAdjacentPosts(slug);

  return (
    <>
      <ReadingProgress />
      <JsonLd
        data={graph(
          blogPostingSchema(post),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Writing", path: "/writing" },
            { name: post.title, path: `/writing/${slug}` },
          ])
        )}
      />

      <div className="mx-auto max-w-6xl px-6">
        <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_15rem] xl:gap-12">
          <article className="mx-auto w-full max-w-2xl py-14 xl:mx-0 xl:max-w-2xl xl:justify-self-center">
            <header>
              <Link
                href="/writing"
                className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
              >
                <span aria-hidden>←</span> Writing
              </Link>

              {post.tags.length > 0 && (
                <TagList tags={post.tags} className="mt-6" />
              )}

              <h1 className="mt-5 text-balance font-display text-[2.2rem] font-semibold leading-[1.08] tracking-tight sm:text-[2.9rem]">
                {post.title}
              </h1>

              <p className="mt-5 text-balance font-serif text-xl leading-relaxed text-muted">
                {post.description}
              </p>

              <div className="label mt-7 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="text-ink">By {site.author.name}</span>
                <span aria-hidden className="text-faint">
                  /
                </span>
                <time dateTime={toISODate(post.date)}>
                  {formatDate(post.date)}
                </time>
                <span aria-hidden className="text-faint">
                  /
                </span>
                <span>{post.readingTime} min read</span>
                {post.updated && (
                  <>
                    <span aria-hidden className="text-faint">
                      /
                    </span>
                    <span>Updated {formatDate(post.updated)}</span>
                  </>
                )}
              </div>
            </header>

            <hr className="rule mt-10" />

            <div
              className="prose mt-12"
              dangerouslySetInnerHTML={{ __html: html }}
            />
            <CodeCopyEnhancer />
            <MermaidDiagrams />
            <ArticleMediaViewer />
            <ArticleHighlighter storageKey={`writing/${slug}`} />

            {/* Sign-off */}
            <div className="mt-16 border-t border-line pt-8">
              <p className="font-serif text-muted">
                Thanks for reading. Written by {site.author.name}. If this was
                useful, you can find more in the{" "}
                <Link href="/writing" className="link">
                  archive
                </Link>{" "}
                or reach me by{" "}
                <a href={`mailto:${site.author.email}`} className="link">
                  email
                </a>
                .
              </p>
            </div>

            {/* Prev / next */}
            {(newer || older) && (
              <nav
                aria-label="More essays"
                className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line sm:grid-cols-2"
              >
                {newer ? (
                  <Link
                    href={`/writing/${newer.slug}`}
                    className="group bg-paper p-5 transition-colors hover:bg-surface"
                  >
                    <span className="label">← Newer</span>
                    <span className="mt-2 block font-display text-lg leading-snug text-ink group-hover:text-accent">
                      {newer.title}
                    </span>
                  </Link>
                ) : (
                  <span aria-hidden />
                )}
                {older ? (
                  <Link
                    href={`/writing/${older.slug}`}
                    className="group bg-paper p-5 text-right transition-colors hover:bg-surface"
                  >
                    <span className="label">Older →</span>
                    <span className="mt-2 block font-display text-lg leading-snug text-ink group-hover:text-accent">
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
              <TableOfContents headings={headings} />
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
