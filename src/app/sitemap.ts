import type { MetadataRoute } from "next";
import pageDates from "@/lib/page-dates.json";
import { getPublishedPosts } from "@/lib/posts";
import { getPublishedCourses } from "@/lib/public-courses";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

type StaticPath = keyof typeof pageDates;

/** The latest of the given dates (ISO strings), as a Date. */
function latest(...dates: Array<string | null | undefined>): Date {
  return new Date(Math.max(...dates.filter((d): d is string => Boolean(d)).map((d) => Date.parse(d))));
}

/**
 * Only canonical, indexable URLs, each with <lastmod>. Fixed pages use the date their content last changed
 * (src/lib/page-dates.json, checked against git by `npm run test:seo`); pages that list courses or posts
 * also move forward when those rows change.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, posts] = await Promise.all([getPublishedCourses(), getPublishedPosts()]);
  const courseDates = courses.map(({ course }) => course.updated_at);
  const postDates = posts.map((p) => p.updated_at);
  const roadmap = courses.find(({ course }) => course.slug === "ai-engineer-roadmap-6-weeks")?.course.updated_at;

  const page = (
    path: StaticPath,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
    ...content: Array<string | null | undefined>
  ) => ({ url: absoluteUrl(path), lastModified: latest(pageDates[path].updated, ...content), changeFrequency, priority });

  return [
    // The home page shows every course and the three newest posts.
    page("/", 1, "weekly", ...courseDates, ...postDates.slice(0, 3)),
    page("/courses", 0.9, "weekly", ...courseDates),
    ...courses.map(({ course }) => ({
      url: absoluteUrl(`/courses/${course.slug}`),
      lastModified: new Date(course.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    // An empty blog is noindex, so it is listed once it has a post.
    ...(posts.length ? [page("/blog", 0.8, "weekly", ...postDates)] : []),
    ...posts.map((p) => ({
      url: absoluteUrl(`/blog/${p.slug}`),
      lastModified: new Date(p.updated_at),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    page("/about", 0.6, "monthly", ...courseDates),
    page("/faq", 0.7, "monthly", roadmap),
    page("/learn/glossary", 0.6, "monthly"),
    page("/contact", 0.4, "yearly"),
    page("/terms", 0.2, "yearly"),
    page("/privacy", 0.2, "yearly"),
    page("/refunds", 0.3, "yearly"),
  ];
}
