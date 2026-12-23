"use client";

import { useMemo } from "react";
import { guideState, type ProgressLesson } from "@/lib/guide-progress";
import { useCourseProgress } from "@/lib/use-course-progress";
import { useGuideBookmarks } from "@/lib/use-guide-bookmarks";

/**
 * One guide's state for this browser: completed lessons plus the bookmark,
 * reduced by guideState. Before hydration it reads as a guide nobody has
 * opened, which is also what the server renders.
 */
export function useGuideState(slug: string, lessons: ProgressLesson[]) {
  const { completed, hydrated } = useCourseProgress(slug);
  const bookmarks = useGuideBookmarks();
  const bookmark = bookmarks[slug] ?? null;

  const state = useMemo(
    () => guideState(lessons, completed, bookmark),
    [lessons, completed, bookmark]
  );
  const completedSet = useMemo(() => new Set(completed), [completed]);

  return { state, completed: completedSet, bookmark, hydrated };
}
