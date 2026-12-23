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
  /**
   * The number the lesson goes by, the one other lessons cite ("lesson 10
   * covers this"). Null for an unnumbered appendix page. See numberLessons.
   */
  number: number | null;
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
  /**
   * Sections meta.json names that have no lessons yet, in meta.json order:
   * the parts of a guide that are planned but not written.
   */
  plannedSections: string[];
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

function readLessonFile(
  dir: string,
  courseSlug: string,
  file: string
): { lesson: Lesson; draft: boolean } {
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
    draft: data.draft === true,
    lesson: {
      courseSlug,
      slug,
      title: data.title.trim(),
      description:
        typeof data.description === "string"
          ? data.description.trim()
          : undefined,
      section:
        typeof data.section === "string" && data.section.trim()
          ? data.section.trim()
          : "Lessons",
      order,
      number: null,
      readingTime: readingTime(content),
      content,
    },
  };
}

function parseLesson(dir: string, courseSlug: string, file: string): Lesson {
  return readLessonFile(dir, courseSlug, file).lesson;
}

/** The number a lesson's file name starts with, "39" in "39-exam-day-playbook". */
function fileNumber(lesson: Lesson): number | null {
  const match = /^(\d+)-/.exec(lesson.slug);
  return match ? Number(match[1]) : null;
}

/**
 * Gives every lesson the number it goes by. Lessons cite each other by number
 * ("lesson 10 covers this"), and that number is their `order`, so a course
 * whose orders run 0, 1, 2 ... (or 1, 2, 3 ...) without a gap shows them as
 * they are. Lessons pushed past that run into sections of their own, like a
 * reference page at order 999, are an appendix and get no number. The same
 * holds for a run with gaps when the file names carry the same numbers
 * ("39-exam-day-playbook" at order 39): the missing lessons are only not
 * written yet. A course whose orders are only a sort key, with gaps between
 * its sections, is numbered by position from 1 instead.
 *
 * The choice is made over every lesson file, drafts included, so a draft held
 * back in production never shifts the numbers of the lessons after it.
 */
function numberLessons(
  files: { lesson: Lesson; draft: boolean }[]
): Lesson[] {
  const visible = files
    .filter(({ draft }) => !isProduction || !draft)
    .map(({ lesson }) => lesson);
  if (files.length === 0) return visible;

  const start = files[0].lesson.order;
  let run = 0;
  while (run < files.length && files[run].lesson.order === start + run) {
    run += 1;
  }
  const runSections = new Set(
    files.slice(0, run).map(({ lesson }) => lesson.section)
  );
  const appendix = files.slice(run);
  const ownNumbers =
    (start === 0 || start === 1) &&
    appendix.length < run &&
    appendix.every(({ lesson }) => !runSections.has(lesson.section));

  const named = files.filter(({ lesson }) => fileNumber(lesson) === lesson.order);
  const namedSections = new Set(named.map(({ lesson }) => lesson.section));
  const unnamed = files.filter((file) => !named.includes(file));
  const numbersInNames =
    unnamed.length < named.length &&
    unnamed.every(({ lesson }) => !namedSections.has(lesson.section));

  if (numbersInNames) {
    named.forEach(({ lesson }) => {
      lesson.number = lesson.order;
    });
  } else if (ownNumbers) {
    files.forEach(({ lesson }, index) => {
      lesson.number = index < run ? lesson.order : null;
    });
  } else {
    visible.forEach((lesson, index) => {
      lesson.number = index + 1;
    });
  }
  return visible;
}

// One read and one frontmatter parse per lesson: the draft flag rides along
// with the parse instead of costing a second pass over every file on disk.
function readLessons(dir: string, courseSlug: string): Lesson[] {
  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .map((file) => readLessonFile(dir, courseSlug, file))
    .sort(
      (a, b) =>
        a.lesson.order - b.lesson.order ||
        a.lesson.slug.localeCompare(b.lesson.slug)
    );
  return numberLessons(files);
}

function stripContent(lesson: Lesson): LessonMeta {
  const { content: _content, ...meta } = lesson;
  void _content;
  return meta;
}

/**
 * Course content is baked into the deployment, so in production a course only
 * needs reading and parsing once per server process. Everything under /learn
 * renders per request (the private-access cookie), which previously meant
 * every one of those navigations re-read and re-parsed all 52 lessons and
 * re-encoded every cover image. Development stays uncached so editing a
 * Markdown file still shows up on reload.
 */
const courseCache = new Map<string, Course>();

function buildCourse(slug: string): Course {
  if (!isProduction) return buildCourseUncached(slug);
  const cached = courseCache.get(slug);
  if (cached) return cached;
  const course = buildCourseUncached(slug);
  courseCache.set(slug, course);
  return course;
}

function buildCourseUncached(slug: string): Course {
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
  const plannedSections = meta.sectionsOrder.filter(
    (name, index, names) =>
      !grouped.has(name) && names.indexOf(name) === index
  );

  return {
    slug,
    title: meta.title,
    description: meta.description,
    status: meta.status,
    cover: meta.cover,
    lessons,
    sections,
    plannedSections,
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
  // The number depends on the whole course, so take it from the course read.
  lesson.number = course.lessons[index].number;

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
