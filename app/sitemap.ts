import type { MetadataRoute } from "next";
import { getAllPosts, getAllTags, tagSlug } from "@/lib/posts";
import { getAllCourses } from "@/lib/courses";
import { getCourseChecklist } from "@/lib/course-checklist";
import { absoluteUrl } from "@/lib/site";
import { localizePath } from "@/lib/i18n/config";

/** hreflang alternates for a page that exists in English and German. */
function languages(path: string) {
  return {
    languages: {
      en: absoluteUrl(path),
      de: absoluteUrl(localizePath(path, "de")),
      "x-default": absoluteUrl(path),
    },
  };
}

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();
  // Already scoped to visible courses, so private guides never leak in here.
  const courses = getAllCourses();
  const now = new Date();

  const writingModified = posts[0] ? new Date(posts[0].date) : now;

  // The portfolio pages that exist in both languages, each listed once per
  // language with the full set of alternates, as Google asks for.
  const bilingualRoutes: MetadataRoute.Sitemap = (
    [
      { path: "/", changeFrequency: "weekly", priority: 1, lastModified: now },
      {
        path: "/writing",
        changeFrequency: "weekly",
        priority: 0.9,
        lastModified: writingModified,
      },
      { path: "/about", changeFrequency: "monthly", priority: 0.6, lastModified: now },
    ] as const
  ).flatMap(({ path, changeFrequency, priority, lastModified }) =>
    (["en", "de"] as const).map((locale) => ({
      url: absoluteUrl(localizePath(path, locale)),
      lastModified,
      changeFrequency,
      priority,
      alternates: languages(path),
    }))
  );

  const staticRoutes: MetadataRoute.Sitemap = [
    ...bilingualRoutes,
    {
      url: absoluteUrl("/learn"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];

  const agentRoutes: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/llms.txt"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/agent.md"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  const courseRoutes: MetadataRoute.Sitemap = courses.flatMap((course) => [
    {
      url: absoluteUrl(`/learn/${course.slug}`),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    ...(getCourseChecklist(course.slug)
      ? [
          {
            url: absoluteUrl(`/learn/${course.slug}/topics`),
            lastModified: now,
            changeFrequency: "monthly" as const,
            priority: 0.6,
          },
        ]
      : []),
    ...course.lessons.map((lesson) => ({
      url: absoluteUrl(`/learn/${course.slug}/${lesson.slug}`),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ]);

  const postRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: absoluteUrl(`/writing/${post.slug}`),
    lastModified: new Date(post.updated ?? post.date),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const tagRoutes: MetadataRoute.Sitemap = getAllTags().map(({ tag }) => ({
    url: absoluteUrl(`/tags/${tagSlug(tag)}`),
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.4,
  }));

  return [
    ...staticRoutes,
    ...agentRoutes,
    ...courseRoutes,
    ...postRoutes,
    ...tagRoutes,
  ];
}
