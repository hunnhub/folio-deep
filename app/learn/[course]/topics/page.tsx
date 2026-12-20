import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  countChecklistItems,
  getCourseChecklist,
} from "@/lib/course-checklist";
import { GuideChecklist } from "@/components/guide-checklist";
import { JsonLd } from "@/components/json-ld";
import { guides } from "@/lib/site";
import { breadcrumbSchema, graph } from "@/lib/structured-data";
import { ArrowLeftIcon } from "@/components/learn-icons";
import { getAccessibleCourse } from "@/lib/learn-access";

type Props = { params: Promise<{ course: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course } = await params;
  const data = await getAccessibleCourse(course);
  const checklist = getCourseChecklist(course);
  if (!data || !checklist) return {};

  const title = `Topics · ${data.title}`;
  return {
    title,
    description: checklist.description,
    alternates: { canonical: `/learn/${course}/topics` },
    openGraph: {
      type: "website",
      siteName: guides.name,
      title: `${title} · ${guides.name}`,
      description: checklist.description,
      url: `/learn/${course}/topics`,
    },
    ...(data.status === "private"
      ? { robots: { index: false, follow: false } }
      : {}),
  };
}

export default async function CourseTopicsPage({ params }: Props) {
  const { course } = await params;
  const data = await getAccessibleCourse(course);
  const checklist = getCourseChecklist(course);
  if (!data || !checklist) notFound();

  const total = countChecklistItems(checklist);
  const sections = checklist.parts.reduce(
    (sum, part) => sum + part.sections.length,
    0
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <JsonLd
        data={graph(
          breadcrumbSchema([
            { name: guides.name, path: guides.path },
            { name: data.title, path: `/learn/${course}` },
            { name: "Topics", path: `/learn/${course}/topics` },
          ])
        )}
      />

      <header className="border-b border-line py-12 sm:py-16">
        <Link
          href={`/learn/${course}`}
          className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" /> {data.title}
        </Link>
        <h1 className="mt-6 break-words text-balance font-display text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
          Topics
        </h1>
        <p className="mt-4 max-w-2xl text-balance font-serif text-base leading-relaxed text-muted sm:text-lg">
          Everything this guide is measured against, in one list. Tick a line
          once you have it covered; the ticks are saved on this device only.
        </p>
        <p className="label mt-6 break-words text-faint">
          {total} {checklist.itemNoun ?? "topic"}s · {sections} sections ·{" "}
          {checklist.parts.length} parts
        </p>
      </header>

      <GuideChecklist checklist={checklist} />

      <div className="border-t border-line py-10">
        <Link
          href={`/learn/${course}`}
          className="label inline-flex items-center gap-1.5 transition-colors hover:text-ink"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" /> Back to the guide
        </Link>
      </div>
    </div>
  );
}
