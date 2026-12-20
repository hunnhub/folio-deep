import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../../exam-room.css";
import "../../exam-review.css";
import { getReviewDeck } from "@/lib/review-deck";
import { readExamRoom } from "@/lib/exercises";
import { ExerciseFocusChrome } from "@/components/exercises/exercise-focus-chrome";
import { ReviewSession } from "@/components/review/review-session";
import { ExamReview } from "@/components/review/exam-review";
import { getAccessibleCourse } from "@/lib/learn-access";

type Props = { params: Promise<{ course: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course } = await params;
  const data = await getAccessibleCourse(course);
  if (!data) return {};

  return {
    title: `Review · ${data.title}`,
    description: readExamRoom(course)
      ? `Your mistake bank and exam readiness for ${data.title}, saved privately on your device.`
      : `Spaced vocabulary review for ${data.title}. Practise the words you are about to forget, saved privately on your device.`,
    alternates: { canonical: `/learn/${course}/review` },
    // A study screen, not a document. Keep it out of the index either way.
    robots: { index: false, follow: false },
  };
}

export default async function ReviewPage({ params }: Props) {
  const { course } = await params;
  const data = await getAccessibleCourse(course);
  if (!data) notFound();
  const backHref = `/learn/${course}`;

  // Exam-prep guides review the questions the reader missed and show how
  // ready they are; language guides review vocabulary.
  const room = readExamRoom(course);
  if (room) {
    return (
      <div className="exercise-focus-root min-h-dvh bg-paper">
        <ExerciseFocusChrome />
        <noscript>
          <div className="mx-auto max-w-xl px-5 py-10">
            <p className="rounded-lg border border-line bg-surface p-4 text-sm text-muted">
              The mistake bank needs JavaScript, because it lives in this
              browser&apos;s storage.
            </p>
            <Link href={backHref} className="link mt-4 inline-block">
              Back to the guide
            </Link>
          </div>
        </noscript>
        <ExamReview
          backHref={backHref}
          courseSlug={course}
          lessons={data.lessons.map((lesson) => ({ slug: lesson.slug, title: lesson.title }))}
          room={room}
        />
      </div>
    );
  }

  const deck = getReviewDeck(course, {
    includePrivate: data.status === "private",
  });
  if (deck.length === 0) notFound();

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
