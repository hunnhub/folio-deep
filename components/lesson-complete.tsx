"use client";

import { useCourseProgress } from "@/lib/use-course-progress";
import { CheckCircleIcon, CircleIcon } from "@/components/learn-icons";

export function LessonComplete({
  courseSlug,
  lessonSlug,
}: {
  courseSlug: string;
  lessonSlug: string;
}) {
  const { isComplete, setComplete } = useCourseProgress(courseSlug);
  const done = isComplete(lessonSlug);

  return (
    <div className="mt-12 border-t border-line pt-8">
      <button
        type="button"
        onClick={() => setComplete(lessonSlug, !done)}
        aria-pressed={done}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors ${
          done
            ? "border-accent bg-accent text-paper"
            : "border-line-strong text-ink hover:border-accent hover:text-accent"
        }`}
      >
        {done ? (
          <CheckCircleIcon className="h-4 w-4" />
        ) : (
          <CircleIcon className="h-4 w-4" />
        )}
        {done ? "Completed" : "Mark as complete"}
      </button>
    </div>
  );
}
