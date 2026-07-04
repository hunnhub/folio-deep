import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourse } from "@/lib/courses";
import { getReviewDeck, getReviewableCourseSlugs } from "@/lib/review-deck";
import { isLearnOff } from "@/lib/learn-visibility";
import { ExerciseFocusChrome } from "@/components/exercises/exercise-focus-chrome";
import { ReviewSession } from "@/components/review/review-session";

export const dynamicParams = false;

type Props = { params: Promise<{ course: string }> };

export function generateStaticParams() {
  return getReviewableCourseSlugs().map((course) => ({ course }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course } = await params;
  const data = getCourse(course);
  if (!data) return {};

  return {
    title: `Review · ${data.title}`,
    description: `Spaced vocabulary review for ${data.title}. Practise the words you are about to forget, saved privately on your device.`,
    alternates: { canonical: `/learn/${course}/review` },
    // A study screen, not a document. Keep it out of the index either way.
    robots: { index: false, follow: false },
  };
}

export default async function ReviewPage({ params }: Props) {
  if (isLearnOff()) notFound();

  const { course } = await params;
  const data = getCourse(course);
  const deck = getReviewDeck(course);
  if (!data || deck.length === 0) notFound();

  const backHref = `/learn/${course}`;

  return (
    <div className="exercise-focus-root min-h-dvh bg-paper">
      <ExerciseFocusChrome />
      <noscript>
        <div className="mx-auto max-w-xl px-5 py-10">
          <p className="rounded-lg border border-line bg-surface p-4 text-sm text-muted">
            Spaced review needs JavaScript so it can schedule cards and save your
            progress on this device.
          </p>
          <Link href={backHref} className="link mt-4 inline-block">
            Back to the guide
          </Link>
        </div>
      </noscript>
      <ReviewSession
        backHref={backHref}
        courseSlug={course}
        courseTitle={data.title}
        deck={deck}
      />
    </div>
  );
}
