import { NextResponse, type NextRequest } from "next/server";
import { getAccessibleCourse } from "@/lib/learn-access";
import { readExamRoom } from "@/lib/exercises";
import { getLessonQuestions } from "@/lib/question-bank";

/**
 * The questions the review page asks again, for the lessons it names:
 * GET /learn/<course>/review/questions?lessons=01-why-the-cloud-exists,00-...
 *
 * The browser knows which questions the reader missed (they live in its
 * storage); this sends the current wording, answers and explanations, so a
 * fix to a question reaches the mistake bank too. Same access rule as the
 * course: a private guide answers only an unlocked reader.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ course: string }> },
) {
  const { course } = await params;
  const data = await getAccessibleCourse(course);
  if (!data || !readExamRoom(course)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const titles = new Map(
    data.lessons.map((lesson) => [lesson.slug, lesson.title]),
  );
  const wanted = (request.nextUrl.searchParams.get("lessons") ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter((slug, i, all) => titles.has(slug) && all.indexOf(slug) === i)
    .slice(0, 60);

  const questions = wanted.flatMap((slug) =>
    getLessonQuestions(course, slug, titles.get(slug) ?? slug),
  );

  return NextResponse.json(
    { questions },
    // Private guides must never land in a shared cache.
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
