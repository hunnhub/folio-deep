import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { readingTime } from "./format";

const POSTS_DIR = path.join(process.cwd(), "content", "posts");

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  tags: string[];
  draft: boolean;
  readingTime: number;
};

export type Post = PostMeta & {
  /** Raw Markdown body, ready for the renderer. */
  content: string;
};

const isProduction = process.env.NODE_ENV === "production";

function requireString(
  value: unknown,
  field: string,
  slug: string
): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(
      `Post "${slug}" is missing a valid "${field}" in its frontmatter.`
    );
  }
  return value.trim();
}

function readPost(fileName: string): Post {
  const slug = fileName.replace(/\.md$/, "");
  const raw = fs.readFileSync(path.join(POSTS_DIR, fileName), "utf8");
  const { data, content } = matter(raw);

  const tags = Array.isArray(data.tags)
    ? data.tags.map((t) => String(t).trim()).filter(Boolean)
    : [];

  return {
    slug,
    title: requireString(data.title, "title", slug),
    description: requireString(data.description, "description", slug),
    date: requireString(data.date, "date", slug),
    updated: typeof data.updated === "string" ? data.updated.trim() : undefined,
    tags,
    draft: data.draft === true,
    readingTime: readingTime(content),
    content,
  };
}

/** Every published post, newest first. Drafts appear only outside production. */
export function getAllPosts(): Post[] {
  if (!fs.existsSync(POSTS_DIR)) return [];

  return fs
    .readdirSync(POSTS_DIR)
    .filter((file) => file.endsWith(".md"))
    .map(readPost)
    .filter((post) => isProduction === false || post.draft === false)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function getPostBySlug(slug: string): Post | null {
  return getAllPosts().find((post) => post.slug === slug) ?? null;
}

export function getAllSlugs(): string[] {
  return getAllPosts().map((post) => post.slug);
}

/** Distinct tags with counts, busiest first then alphabetical. */
export function getAllTags(): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const post of getAllPosts()) {
    for (const tag of post.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function getPostsByTag(tag: string): Post[] {
  const wanted = tag.toLowerCase();
  return getAllPosts().filter((post) =>
    post.tags.some((t) => t.toLowerCase() === wanted)
  );
}

/** Older/newer neighbours for in-article navigation (by date order). */
export function getAdjacentPosts(slug: string): {
  newer: PostMeta | null;
  older: PostMeta | null;
} {
  const posts = getAllPosts();
  const index = posts.findIndex((post) => post.slug === slug);
  if (index === -1) return { newer: null, older: null };
  return {
    newer: index > 0 ? toMeta(posts[index - 1]) : null,
    older: index < posts.length - 1 ? toMeta(posts[index + 1]) : null,
  };
}

function toMeta(post: Post): PostMeta {
  const { content: _content, ...meta } = post;
  void _content;
  return meta;
}

/** Convenience: turn a tag into its URL-safe slug. */
export function tagSlug(tag: string): string {
  return tag.toLowerCase().replace(/\s+/g, "-");
}
