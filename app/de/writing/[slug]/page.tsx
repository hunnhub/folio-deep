import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllSlugs, getPostBySlug } from "@/lib/posts";
import { PostView } from "@/components/views/post-view";
import { postMetadata } from "@/lib/i18n/page-metadata";

// Unknown slugs fall through to notFound() below, so a miss shows the German
// 404 inside the German chrome rather than the English one.

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return postMetadata(slug);
}

export default async function GermanPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  return <PostView post={post} locale="de" />;
}
