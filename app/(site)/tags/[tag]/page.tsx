import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllTags, getPostsByTag, tagSlug } from "@/lib/posts";
import { PostList } from "@/components/post-list";
import { site } from "@/lib/site";

export const dynamicParams = false;

type Props = { params: Promise<{ tag: string }> };

export function generateStaticParams() {
  return getAllTags().map(({ tag }) => ({ tag: tagSlug(tag) }));
}

function resolveTag(slug: string): string | null {
  return getAllTags().find((t) => tagSlug(t.tag) === slug)?.tag ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  const resolved = resolveTag(tag);
  if (!resolved) return {};

  return {
    title: `${resolved} · Writing`,
    description: `Essays by ${site.author.name} tagged “${resolved}”.`,
    alternates: { canonical: `/tags/${tag}` },
    openGraph: {
      type: "website",
      title: `Writing tagged “${resolved}” · ${site.name}`,
      description: `Essays tagged “${resolved}”.`,
      url: `/tags/${tag}`,
    },
  };
}

export default async function TagPage({ params }: Props) {
  const { tag } = await params;
  const resolved = resolveTag(tag);
  if (!resolved) notFound();

  const posts = getPostsByTag(resolved);

  return (
    <div className="mx-auto max-w-5xl px-6">
      <header className="border-b border-line py-16 sm:py-20">
        <Link
          href="/writing"
          className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
        >
          <span aria-hidden>←</span> All writing
        </Link>
        <h1 className="mt-6 font-display text-4xl font-medium tracking-tight sm:text-5xl">
          <span className="text-faint">#</span> {resolved}
        </h1>
        <p className="mt-4 font-serif text-lg text-muted">
          {posts.length} {posts.length === 1 ? "essay" : "essays"} on this
          subject.
        </p>
      </header>

      <div className="py-10">
        <PostList posts={posts} />
      </div>
    </div>
  );
}
