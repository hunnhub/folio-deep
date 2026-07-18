import type { Metadata } from "next";
import { getAllCourses } from "@/lib/courses";
import { GuideCard } from "@/components/guide-card";
import { JsonLd } from "@/components/json-ld";
import { guides } from "@/lib/site";
import { graph, guidesCollectionSchema } from "@/lib/structured-data";

// Description and OG identity come from the Deepak Guides layout. The title
// is pinned as absolute so the root layout's "%s · Deepak Kumar Khatri"
// template cannot wrap the brand, and the canonical so the page does not
// inherit the root "/".
export const metadata: Metadata = {
  title: { absolute: `${guides.name} · ${guides.tagline}` },
  alternates: { canonical: guides.path },
};

export default function LearnPage() {
  const courses = getAllCourses();

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <JsonLd data={graph(guidesCollectionSchema(courses))} />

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
