import type { Metadata } from "next";
import { getAllPosts, type PostMeta } from "@/lib/posts";
import { getYear } from "@/lib/format";
import { PostList } from "@/components/post-list";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Writing",
  description: `Every essay by ${site.author.name} on software engineering, systems, AI, and the craft of building things that last.`,
  alternates: { canonical: "/writing" },
  openGraph: {
    type: "website",
    title: `Writing · ${site.name}`,
    description: `Every essay by ${site.author.name}, newest first.`,
    url: "/writing",
  },
};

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

export default function WritingPage() {
  const posts = getAllPosts();
  const years = groupByYear(posts);

  return (
    <div className="mx-auto max-w-5xl px-6">
      <header className="border-b border-line py-16 sm:py-20">
        <h1 className="font-display text-5xl font-medium tracking-tight">
          Writing
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-muted">
          {posts.length} {posts.length === 1 ? "essay" : "essays"}, newest
          first. Long-form notes on systems, the web stack, AI, and the craft
          of building software that lasts. Meant to be read, not skimmed.
        </p>
      </header>

      <div className="py-10">
        {years.map(([year, yearPosts]) => (
          <section key={year} className="pt-12 first:pt-2">
            <div className="mb-3 flex items-baseline gap-3">
              <h2 className="font-display text-3xl font-medium text-ink">
                {year}
              </h2>
              <span className="label">
                {yearPosts.length} {yearPosts.length === 1 ? "essay" : "essays"}
              </span>
            </div>
            <PostList posts={yearPosts} />
          </section>
        ))}

        {posts.length === 0 && (
          <p className="border-t border-line py-10 text-muted">
            The first essays are being written. Check back soon.
          </p>
        )}
      </div>
    </div>
  );
}
