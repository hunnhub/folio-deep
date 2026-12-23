import type { Metadata } from "next";
import Image from "next/image";
import { getAllCourses } from "@/lib/courses";
import { arrangeShelf } from "@/lib/guide-shelf";
import { JsonLd } from "@/components/json-ld";
import { guides } from "@/lib/site";
import { graph, guidesCollectionSchema } from "@/lib/structured-data";
import { canViewPrivateCourses } from "@/lib/learn-access";
import { privateCoursesAreGloballyVisible } from "@/lib/learn-access-core";
import { LeftOff } from "@/components/shelf/left-off";
import { ShelfGuideEntry } from "@/components/shelf/shelf-guide";
import "./guides-shelf.css";

// Description and OG identity come from the Deepak Guides layout. The title
// is pinned as absolute so the root layout's "%s · Deepak Kumar Khatri"
// template cannot wrap the brand, and the canonical so the page does not
// inherit the root "/".
export const metadata: Metadata = {
  title: { absolute: `${guides.name} · ${guides.tagline}` },
  alternates: { canonical: guides.path },
};

/**
 * The shelf. A first visit reads who writes these and why, then the guides
 * in their groups, each saying how much of it exists and where to begin. A
 * returning reader also gets "Where you left off" beside the introduction,
 * and every guide shows how far through it they are, all from this browser's
 * own progress.
 */
export default async function LearnPage() {
  const includePrivate = await canViewPrivateCourses();
  const courses = getAllCourses({ includePrivate });
  const publicCourses = courses.filter((course) => course.status === "public");
  const showingPrivate = courses.length > publicCourses.length;
  const groups = arrangeShelf(courses);
  const leftOffGuides = groups.flatMap((group) =>
    group.guides.map((guide) => ({
      slug: guide.slug,
      title: guide.title,
      lessons: guide.lessons,
    }))
  );

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <JsonLd data={graph(guidesCollectionSchema(publicCourses))} />

      <header className="grid gap-10 border-b border-line pb-12 pt-12 sm:pb-16 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
        <div className="min-w-0">
          <h1 className="max-w-[16ch] text-balance font-display text-[2.4rem] font-semibold leading-[1.06] tracking-tight sm:text-[3.4rem]">
            Study guides, written while I learn
          </h1>
          <div className="mt-7 flex max-w-2xl items-start gap-4">
            <Image
              src="/photos/deepak-byline.webp"
              alt="Deepak Kumar Khatri"
              width={112}
              height={112}
              sizes="3.5rem"
              priority
              className="mt-1 h-14 w-14 shrink-0 rounded-full object-cover"
            />
            <p className="text-pretty text-lg leading-relaxed text-muted">
              I&apos;m Deepak, a software engineer in Siegen. When I need to
              learn a subject properly, for an exam, an interview or a new
              language, I write it up as a guide, one lesson at a time, and
              study from it myself.
            </p>
          </div>
          <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-muted">
            Every guide starts at the beginning and is meant to be read in
            order. They are free, there is no account, and your place in each
            one is kept in this browser.
          </p>
        </div>

        <LeftOff guides={leftOffGuides} />
      </header>

      {groups.map((group, groupIndex) => (
        <section
          key={group.id}
          aria-labelledby={`shelf-${group.id}`}
          className="border-b border-line py-12 last:border-b-0 sm:py-16"
        >
          <div className="max-w-2xl">
            <h2
              id={`shelf-${group.id}`}
              className="font-display text-[1.7rem] font-semibold tracking-tight sm:text-3xl"
            >
              {group.title}
            </h2>
            {(group.note || group.start) && (
              <p className="mt-3 text-pretty leading-relaxed text-muted">
                {group.note}
                {group.note && group.start ? " " : ""}
                {group.start}
              </p>
            )}
          </div>

          <ol className="mt-10 space-y-14 sm:space-y-12">
            {group.guides.map((guide, index) => (
              <ShelfGuideEntry
                key={guide.slug}
                guide={guide}
                eager={groupIndex === 0 && index === 0}
              />
            ))}
          </ol>
        </section>
      ))}

      {courses.length === 0 && (
        <p className="py-16 text-muted">
          The first guide is still being written. Check back soon.
        </p>
      )}

      {showingPrivate && (
        <div className="border-t border-line py-8 text-sm text-faint">
          {privateCoursesAreGloballyVisible() ? (
            <p>
              Guides marked private show here because this server is set to
              show every guide.
            </p>
          ) : (
            <form action="/learn/lock" method="post">
              Guides marked private show here because this browser is
              unlocked.{" "}
              <button type="submit" className="link text-muted">
                Lock them again
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
