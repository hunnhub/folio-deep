import { cache } from "react";
import { cookies } from "next/headers";
import {
  getCourse,
  getLessonWithContext,
  type Course,
} from "@/lib/courses";
import {
  LEARN_ACCESS_COOKIE,
  privateCoursesAreGloballyVisible,
  verifyLearnAccessToken,
} from "@/lib/learn-access-core";

/** Request-scoped authorization, deduplicated across metadata and page renders. */
export const canViewPrivateCourses = cache(async (): Promise<boolean> => {
  if (privateCoursesAreGloballyVisible()) return true;

  const token = (await cookies()).get(LEARN_ACCESS_COOKIE)?.value;
  return verifyLearnAccessToken(token);
});

export const getAccessibleCourse = cache(
  async (slug: string): Promise<Course | null> => {
    const course = getCourse(slug, { includePrivate: true });
    if (!course || course.status === "public") return course;
    return (await canViewPrivateCourses()) ? course : null;
  }
);

export const getAccessibleLessonWithContext = cache(
  async (courseSlug: string, lessonSlug: string) => {
    const context = getLessonWithContext(courseSlug, lessonSlug, {
      includePrivate: true,
    });
    if (!context || context.course.status === "public") return context;
    return (await canViewPrivateCourses()) ? context : null;
  }
);
