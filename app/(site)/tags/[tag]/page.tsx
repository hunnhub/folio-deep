import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllTags, tagSlug } from "@/lib/posts";
import { TagView } from "@/components/views/writing-view";
import { resolveTag, tagMetadata } from "@/lib/i18n/page-metadata";

export const dynamicParams = false;

type Props = { params: Promise<{ tag: string }> };

export function generateStaticParams() {
  return getAllTags().map(({ tag }) => ({ tag: tagSlug(tag) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  return tagMetadata(tag, "en");
}

export default async function TagPage({ params }: Props) {
  const { tag } = await params;
  const resolved = resolveTag(tag);
  if (!resolved) notFound();

  return <TagView tag={resolved} locale="en" />;
}
