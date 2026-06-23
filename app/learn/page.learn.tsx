import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllCourses } from "@/lib/courses";
import { GuideCard } from "@/components/guide-card";
import { site } from "@/lib/site";
import { isLearnOff } from "@/lib/learn-visibility";

export const metadata: Metadata = {
  title: "Guides",
  description: `Guides by ${site.author.name}: step-by-step paths through subjects worth understanding properly, written to build real intuition rather than interview answers.`,
  alternates: { canonical: "/learn" },
  openGraph: {
    type: "website",
    title: `Guides · ${site.name}`,
    description:
      "Step-by-step paths through subjects worth understanding properly.",
    url: "/learn",
  },
};

export default function LearnPage() {
  if (isLearnOff()) notFound();

  const courses = getAllCourses();

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      <header className="border-b border-line py-16 sm:py-20">
        <p className="label mb-5">Learn</p>
        <h1 className="font-display text-5xl font-medium tracking-tight">
          Guides
        </h1>
        <p className="mt-4 max-w-2xl font-serif text-lg leading-relaxed text-muted">
          Step-by-step paths through the subjects I want to actually understand,
          not just pass an interview on. Each one builds from first principles to
          something you can reason about on your own. Work through a guide in
          order; your place is saved privately on this device.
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
