import Link from "next/link";
import { getAllPosts } from "@/lib/posts";
import { site } from "@/lib/site";
import { PostList } from "@/components/post-list";

export default function HomePage() {
  const posts = getAllPosts();
  const latest = posts.slice(0, 5);

  return (
    <div className="mx-auto max-w-5xl px-6">
      {/* Masthead — a person introducing their notebook, not a product. */}
      <section className="border-b border-line py-20 sm:py-28">
        <p className="label mb-6">
          {site.author.name} · {site.author.jobTitle}
        </p>
        <h1 className="max-w-3xl text-balance font-display text-[2.6rem] font-medium leading-[1.05] tracking-tight sm:text-[3.4rem]">
          I write about software, and the patience it takes to build it well.
        </h1>
        <p className="mt-7 max-w-2xl font-serif text-xl leading-relaxed text-muted">
          This is my notebook. Essays on engineering, systems, and the quiet
          habits that separate code that merely works from code that lasts — no
          hot takes, no productivity theatre. Just careful notes for people who
          would rather understand a thing than skim past it.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-3">
          <Link
            href="/writing"
            className="group inline-flex items-center gap-2 font-display text-lg text-ink"
          >
            <span className="border-b border-accent pb-0.5">
              Read the writing
            </span>
            <span
              aria-hidden
              className="text-accent transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </Link>
          <Link href="/about" className="link text-muted">
            More about me
          </Link>
        </div>
      </section>

      {/* Latest writing */}
      <section className="py-14">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="label">Latest writing</h2>
          {posts.length > latest.length && (
            <Link href="/writing" className="label transition-colors hover:text-ink">
              All writing →
            </Link>
          )}
        </div>

        {latest.length > 0 ? (
          <PostList posts={latest} />
        ) : (
          <p className="border-t border-line py-10 text-muted">
            The first essays are being written. Check back soon.
          </p>
        )}
      </section>
    </div>
  );
}
