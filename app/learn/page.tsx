import type { Metadata } from "next";
import Link from "next/link";
import { getAllCourses } from "@/lib/courses";
import { GuideCard } from "@/components/guide-card";
import { JsonLd } from "@/components/json-ld";
import { guides } from "@/lib/site";
import { graph, guidesCollectionSchema } from "@/lib/structured-data";
import { canViewPrivateCourses } from "@/lib/learn-access";
import { isLearnAccessConfigured } from "@/lib/learn-access-core";

// Description and OG identity come from the Deepak Guides layout. The title
// is pinned as absolute so the root layout's "%s · Deepak Kumar Khatri"
// template cannot wrap the brand, and the canonical so the page does not
// inherit the root "/".
export const metadata: Metadata = {
  title: { absolute: `${guides.name} · ${guides.tagline}` },
  alternates: { canonical: guides.path },
};

export default async function LearnPage() {
  const includePrivate = await canViewPrivateCourses();
  const courses = getAllCourses({ includePrivate });
  const publicCourses = courses.filter((course) => course.status === "public");
  const showingPrivate = courses.length > publicCourses.length;

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <JsonLd data={graph(guidesCollectionSchema(publicCourses))} />

      <header className="border-b border-line py-16 sm:py-20">
        <p className="label mb-5">The shelf</p>
        <h1 className="font-display text-5xl font-medium tracking-tight">
          {guides.name}
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-muted">
          Step-by-step paths through the subjects I want to actually
          understand, not just pass an interview on. Each guide builds from
          first principles to something you can reason about on your own. Work
          through one in order; your place is saved privately on this device.
        </p>
        {showingPrivate ? (
          <div className="mt-7 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface/45 px-4 py-3 text-sm text-muted">
            <span>Private guides are unlocked in this browser.</span>
            <form action="/learn/lock" method="post" className="sm:ml-auto">
              <button type="submit" className="link text-ink">
                Lock them
              </button>
            </form>
          </div>
        ) : isLearnAccessConfigured() ? (
          <Link href="/learn/unlock" className="link mt-6 inline-block text-sm text-muted">
            Open a private preview
          </Link>
        ) : null}
      </header>

      <div className="grid gap-6 py-12 sm:grid-cols-2">
        {courses.map((course) => (
          <GuideCard key={course.slug} course={course} headingLevel="h2" />
        ))}

        {courses.length === 0 && (
          <p className="text-muted">More guides are on the way.</p>
        )}
      </div>
    </div>
  );
}
