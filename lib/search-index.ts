import { getAllPosts, getAllTags, tagSlug } from "./posts";
import { getAllCourses, getAllLessonsWithContent } from "./courses";
import { collectHeadings } from "./markdown";
import { profile } from "./profile";
import { isLearnDiscoverable } from "./learn-visibility";

/**
 * The site-wide search index: one flat list of small documents covering
 * pages, essays (and the sections inside them), tags, guides, lessons, and
 * projects. Built server-side and served as static JSON from
 * `/search-index.json`; all matching happens in the browser so results cost
 * nothing but a lookup.
 *
 * Learn content is included only while the learn section is discoverable,
 * the same rule the primary nav follows, so a private build never lists
 * lesson titles in a public file.
 */

export type SearchDocType =
  | "page"
  | "post"
  | "section"
  | "tag"
  | "guide"
  | "lesson"
  | "project";

export type SearchDoc = {
  id: string;
  type: SearchDocType;
  title: string;
  href: string;
  /** One quiet line shown under the title. */
  context?: string;
  /** Matchable but never displayed. */
  keywords?: string;
};

function clip(text: string, max = 110): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function buildSearchIndex(): SearchDoc[] {
  const docs: SearchDoc[] = [];

  docs.push(
    {
      id: "page:home",
      type: "page",
      title: "Home",
      href: "/",
      context: "Introduction, current work, selected projects",
      keywords: "deepak kumar khatri portfolio start overview",
    },
    {
      id: "page:writing",
      type: "page",
      title: "Writing",
      href: "/writing",
      context: "Essays and notes, newest first",
      keywords: "blog posts articles essays notes index",
    },
    {
      id: "page:projects",
      type: "page",
      title: "Projects",
      href: "/#work",
      context: "Selected work, on the home page",
      keywords: "work portfolio case studies",
    },
    {
      id: "page:about",
      type: "page",
      title: "About",
      href: "/about",
      context: "Background, experience, and how to reach me",
      keywords: "cv resume bio experience education skills contact email",
    }
  );

  for (const post of getAllPosts()) {
    docs.push({
      id: `post:${post.slug}`,
      type: "post",
      title: post.title,
      href: `/writing/${post.slug}`,
      context: clip(post.description),
      keywords: post.tags.join(" "),
    });
    for (const heading of collectHeadings(post.content)) {
      docs.push({
        id: `section:${post.slug}#${heading.id}`,
        type: "section",
        title: heading.text,
        href: `/writing/${post.slug}#${heading.id}`,
        context: post.title,
      });
    }
  }

  for (const { tag, count } of getAllTags()) {
    docs.push({
      id: `tag:${tag}`,
      type: "tag",
      title: tag,
      href: `/tags/${tagSlug(tag)}`,
      context: `${count} ${count === 1 ? "post" : "posts"}`,
    });
  }

  if (isLearnDiscoverable()) {
    const courses = getAllCourses();

    docs.push({
      id: "page:learn",
      type: "page",
      title: "Learn",
      href: "/learn",
      context: "Guides: step-by-step paths through whole subjects",
      keywords: "courses guides study lessons learning",
    });

    for (const course of courses) {
      docs.push({
        id: `guide:${course.slug}`,
        type: "guide",
        title: course.title,
        href: `/learn/${course.slug}`,
        context: clip(course.description, 90),
        keywords: `guide course ${course.lessonCount} lessons`,
      });
    }

    const courseTitles = new Map(courses.map((c) => [c.slug, c.title]));
    for (const lesson of getAllLessonsWithContent()) {
      const headingText = collectHeadings(lesson.content)
        .map((h) => h.text)
        .join(" ");
      docs.push({
        id: `lesson:${lesson.courseSlug}/${lesson.slug}`,
        type: "lesson",
        title: lesson.title,
        href: `/learn/${lesson.courseSlug}/${lesson.slug}`,
        context: `${courseTitles.get(lesson.courseSlug) ?? lesson.courseSlug} · ${lesson.section}`,
        keywords: [lesson.description ?? "", headingText].join(" ").trim(),
      });
    }
  }

  for (const project of profile.projects) {
    docs.push({
      id: `project:${project.name}`,
      type: "project",
      title: project.name,
      href: "/#work",
      context: project.kind,
      keywords: `${project.stack.join(" ")} ${clip(project.description, 160)}`,
    });
  }

  return docs;
}
