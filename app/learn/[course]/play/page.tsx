import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OopGame } from "@/components/oop-game/oop-game";
import { getAccessibleCourse } from "@/lib/learn-access";

type Props = { params: Promise<{ course: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course } = await params;
  if (course !== "oop-java") return {};
  const data = await getAccessibleCourse(course);
  if (!data) return {};

  return {
    title: `Object Grove · ${data.title}`,
    description:
      "Explore an OOP adventure map with six playable missions: robot gardens, a parcel workshop, a pocket bank, and a delivery harbor. Learn classes, constructors, encapsulation, and polymorphism by doing.",
    alternates: { canonical: `/learn/${course}/play` },
    // Like the review route, this is a practice screen, not an indexed lesson.
    robots: { index: false, follow: false },
  };
}

export default async function PlayPage({ params }: Props) {
  const { course } = await params;
  if (course !== "oop-java") notFound();
  const data = await getAccessibleCourse(course);
  if (!data) notFound();

  return (
    <div className="min-h-dvh">
      <noscript>
        <div className="mx-auto max-w-xl px-5 py-10">
          <p className="rounded-lg border border-line bg-surface p-4 text-sm text-muted">
            Object Grove needs JavaScript for its interactive missions and to save
            progress on this device. Enable JavaScript to play.
          </p>
          <Link href={`/learn/${course}`} className="link mt-4 inline-block">
            Back to the OOP guide
          </Link>
        </div>
      </noscript>
      <OopGame />
    </div>
  );
}
