import { getAllSlugs, getPostBySlug } from "@/lib/posts";
import { formatDate } from "@/lib/format";
import { renderEssayCard } from "@/lib/og/portfolio-card";
import { site } from "@/lib/site";

export const alt = `An essay by ${site.author.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  return renderEssayCard({
    title: post?.title ?? site.name,
    meta: post
      ? `${site.author.name}, ${formatDate(post.date)}, ${post.readingTime} min read`
      : site.tagline,
  });
}
