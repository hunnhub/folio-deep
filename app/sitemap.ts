import type { MetadataRoute } from "next";
import { getAllPosts, getAllTags, tagSlug } from "@/lib/posts";
import { getAllCourses } from "@/lib/courses";
import { isLearnDiscoverable } from "@/lib/learn-visibility";
import { absoluteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();
  const includeLearn = isLearnDiscoverable();
  const courses = includeLearn ? getAllCourses() : [];
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "weekly", priority: 1 },
    {
      url: absoluteUrl("/writing"),
      lastModified: posts[0] ? new Date(posts[0].date) : now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...(includeLearn
      ? [
          {
            url: absoluteUrl("/learn"),
            lastModified: now,
            changeFrequency: "weekly" as const,
            priority: 0.9,
          },
        ]
      : []),
    { url: absoluteUrl("/about"), lastModified: now, changeFrequency: "monthly", priority: 0.6 },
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
