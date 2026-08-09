import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { readingTime } from "./format";
import { learnAssetDataUri } from "./course-assets";

/**
 * Courses are structured, ordered learning paths. Drop a folder in
 * `content/courses/<slug>/` with an optional `meta.json` ({ title, description,
 * status, sections: [...] }) and Markdown lessons. Each lesson's frontmatter
 * carries `title`, `section`, `order`, and optional `description`. Lessons are
 * sorted by `order` and grouped into sections so readers can follow them top
 * to bottom.
 *
 * Releasing a course is a metadata edit: `status` in meta.json is either
 * "public" (ships everywhere) or "private" (the default). Private courses are
 * fully visible in development. In production they are omitted from public
 * listings, static params, the sitemap, and the search index. An authenticated
 * request may explicitly include them without changing those public outputs.
 */

const COURSES_DIR = path.join(process.cwd(), "content", "courses");
const isProduction = process.env.NODE_ENV === "production";

export type CourseStatus = "public" | "private";

export type CourseVisibilityOptions = {
  /** Request-scoped authorization; never set this from untrusted input. */
  includePrivate?: boolean;
};

function environmentIncludesPrivateCourses(): boolean {
  if (!isProduction) return true;
  return process.env.LEARN_VISIBILITY?.trim().toLowerCase() === "all";
}

function courseIsVisible(
  status: CourseStatus,
  options: CourseVisibilityOptions = {}
): boolean {
  return (
    status === "public" ||
    options.includePrivate === true ||
    environmentIncludesPrivateCourses()
  );
}

export type LessonMeta = {
  courseSlug: string;
  slug: string;
  title: string;
  description?: string;
  section: string;
  order: number;
  readingTime: number;
};

export type Lesson = LessonMeta & { content: string };

export type CourseSection = { name: string; lessons: LessonMeta[] };

export type Course = {
  slug: string;
  title: string;
  description: string;
  /** "public" ships to production; "private" (default) is development-only. */
  status: CourseStatus;
  /** Optional cover art for the guide card, a path under `public/`. */
  cover?: string;
  lessons: LessonMeta[];
  sections: CourseSection[];
  lessonCount: number;
  totalReadingTime: number;
};

function titleCase(slug: string): string {
  return slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function readMeta(
  dir: string,
  slug: string
): {
  title: string;
  description: string;
  status: CourseStatus;
  cover?: string;
  sectionsOrder: string[];
} {
  const metaPath = path.join(dir, "meta.json");
  if (fs.existsSync(metaPath)) {
    try {
      const m = JSON.parse(fs.readFileSync(metaPath, "utf8")) as {
        title?: unknown;
        description?: unknown;
        status?: unknown;
        cover?: unknown;
        sections?: unknown;
      };
      return {
        title: typeof m.title === "string" ? m.title : titleCase(slug),
        description: typeof m.description === "string" ? m.description : "",
        status: m.status === "public" ? "public" : "private",
        cover:
          typeof m.cover === "string" && m.cover.trim()
            ? learnAssetDataUri(m.cover.trim()) ?? m.cover.trim()
            : undefined,
        sectionsOrder: Array.isArray(m.sections)
          ? m.sections.map((s) => String(s))
          : [],
      };
    } catch {
      /* fall through to defaults on malformed meta */
    }
  }
  return {
    title: titleCase(slug),
    description: "",
    status: "private",
    sectionsOrder: [],
  };
}

function parseLesson(dir: string, courseSlug: string, file: string): Lesson {
  const slug = file.replace(/\.md$/, "");
  const raw = fs.readFileSync(path.join(dir, file), "utf8");
  const { data, content } = matter(raw);

  if (typeof data.title !== "string" || data.title.trim() === "") {
    throw new Error(`Lesson "${courseSlug}/${slug}" is missing a "title".`);
  }

  const order =
    typeof data.order === "number"
      ? data.order
      : Number.parseInt(slug, 10) || 9999;

  return {
    courseSlug,
    slug,
    title: data.title.trim(),
    description:
      typeof data.description === "string" ? data.description.trim() : undefined,
    section:
      typeof data.section === "string" && data.section.trim()
        ? data.section.trim()
        : "Lessons",
    order,
    readingTime: readingTime(content),
    content,
  };
}

function readLessons(dir: string, courseSlug: string): Lesson[] {
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .map((file) => parseLesson(dir, courseSlug, file))
    .filter((lesson) => !isProduction || lessonIsPublished(dir, lesson))
    .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

function lessonIsPublished(dir: string, lesson: Lesson): boolean {
  const raw = fs.readFileSync(path.join(dir, `${lesson.slug}.md`), "utf8");
  return matter(raw).data.draft !== true;
}

function stripContent(lesson: Lesson): LessonMeta {
  const { content: _content, ...meta } = lesson;
  void _content;
  return meta;
}

function buildCourse(slug: string): Course {
  const dir = path.join(COURSES_DIR, slug);
  const meta = readMeta(dir, slug);
  const lessons = readLessons(dir, slug).map(stripContent);

  const grouped = new Map<string, LessonMeta[]>();
  for (const lesson of lessons) {
    const bucket = grouped.get(lesson.section);
    if (bucket) bucket.push(lesson);
    else grouped.set(lesson.section, [lesson]);
  }

  const orderedNames = [
    ...meta.sectionsOrder.filter((name) => grouped.has(name)),
    ...[...grouped.keys()].filter((name) => !meta.sectionsOrder.includes(name)),
  ];
  const sections = orderedNames.map((name) => ({
    name,
    lessons: grouped.get(name) ?? [],
  }));

  return {
    slug,
    title: meta.title,
    description: meta.description,
    status: meta.status,
    cover: meta.cover,
    lessons,
    sections,
    lessonCount: lessons.length,
    totalReadingTime: lessons.reduce((sum, l) => sum + l.readingTime, 0),
  };
}

/**
 * Whether a course may be shown in the current environment. The one gate every
 * course consumer (listings, params, sitemap, search, exercises) goes through.
 */
export function isCourseVisible(
  slug: string,
  options: CourseVisibilityOptions = {}
): boolean {
  const dir = path.join(COURSES_DIR, slug);
  if (!fs.existsSync(dir)) return false;
  return courseIsVisible(readMeta(dir, slug).status, options);
}

export function getAllCourses(
  options: CourseVisibilityOptions = {}
): Course[] {
  if (!fs.existsSync(COURSES_DIR)) return [];
  return fs
    .readdirSync(COURSES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => buildCourse(entry.name))
    .filter(
      (course) =>
        courseIsVisible(course.status, options) && course.lessonCount > 0
    )
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function getCourse(
  slug: string,
  options: CourseVisibilityOptions = {}
): Course | null {
  const dir = path.join(COURSES_DIR, slug);
  if (!fs.existsSync(dir)) return null;
  const course = buildCourse(slug);
  return courseIsVisible(course.status, options) && course.lessonCount > 0
    ? course
    : null;
}

export function getLessonWithContext(
  courseSlug: string,
  lessonSlug: string,
  options: CourseVisibilityOptions = {}
) {
  const course = getCourse(courseSlug, options);
  if (!course) return null;

  const dir = path.join(COURSES_DIR, courseSlug);
  const file = path.join(dir, `${lessonSlug}.md`);
  if (!fs.existsSync(file)) return null;

  const lesson = parseLesson(dir, courseSlug, `${lessonSlug}.md`);
  const index = course.lessons.findIndex((l) => l.slug === lessonSlug);
  if (index === -1) return null;

  return {
    course,
    lesson,
    index,
    total: course.lessons.length,
    prev: index > 0 ? course.lessons[index - 1] : null,
    next: index < course.lessons.length - 1 ? course.lessons[index + 1] : null,
  };
}

/**
 * Every lesson across every course with its Markdown body attached. For
 * build-time consumers (the search index) that need to look inside lessons;
 * page rendering should keep using the lighter meta shapes above.
 */
export function getAllLessonsWithContent(
  options: CourseVisibilityOptions = {}
): Lesson[] {
  if (!fs.existsSync(COURSES_DIR)) return [];
  return fs
    .readdirSync(COURSES_DIR, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() && isCourseVisible(entry.name, options)
    )
    .flatMap((entry) =>
      readLessons(path.join(COURSES_DIR, entry.name), entry.name)
    );
}

export function getAllCourseLessonParams(
  options: CourseVisibilityOptions = {}
): {
  course: string;
  lesson: string;
}[] {
  return getAllCourses(options).flatMap((course) =>
    course.lessons.map((lesson) => ({
      course: course.slug,
      lesson: lesson.slug,
    }))
  );
}

export function courseHref(slug: string): string {
  return `/learn/${slug}`;
}

export function lessonHref(courseSlug: string, lessonSlug: string): string {
  return `/learn/${courseSlug}/${lessonSlug}`;
}
