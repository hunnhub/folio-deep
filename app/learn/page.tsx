import type { Metadata } from "next";
import Link from "next/link";
import { getAllCourses } from "@/lib/courses";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Learn",
  description: `Free, structured courses by ${site.author.name}. Follow each one from first principles to the finish, and track your progress as you go.`,
  alternates: { canonical: "/learn" },
  openGraph: {
    type: "website",
    title: `Learn · ${site.name}`,
    description: "Free, structured courses you can follow start to finish.",
    url: "/learn",
  },
};

export default function LearnPage() {
  const courses = getAllCourses();

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <header className="border-b border-line py-16 sm:py-20">
        <p className="label mb-5">Learn</p>
        <h1 className="font-display text-5xl font-medium tracking-tight">
          Courses
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-muted">
          Structured paths, not scattered posts. Each course goes from first
          principles to something you can actually use, one lesson at a time.
          Free, no sign-up. Your progress is saved privately in your browser.
        </p>
      </header>

      <div className="grid gap-6 py-12 sm:grid-cols-2">
        {courses.map((course) => (
          <Link
            key={course.slug}
            href={`/learn/${course.slug}`}
            className="group flex flex-col rounded-2xl border border-line p-6 transition-colors hover:border-line-strong"
          >
            <h2 className="font-display text-2xl font-medium leading-snug text-ink transition-colors group-hover:text-accent">
              {course.title}
            </h2>
            <p className="mt-2 flex-1 leading-relaxed text-muted">
              {course.description}
            </p>
            <p className="label mt-6 text-faint">
              {course.lessonCount} lessons · {course.sections.length} sections ·{" "}
              {course.totalReadingTime} min
            </p>
          </Link>
        ))}

        {courses.length === 0 && (
          <p className="text-muted">Courses are on the way. Check back soon.</p>
        )}
      </div>
    </div>
  );
}
