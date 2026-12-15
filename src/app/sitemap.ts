import type { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/posts";
import { getPublishedCourses } from "@/lib/public-courses";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, posts] = await Promise.all([getPublishedCourses(), getPublishedPosts()]);
  const page = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]) => ({
    url: absoluteUrl(path),
    changeFrequency,
    priority,
  });
  return [
    page("/", 1, "weekly"),
    page("/courses", 0.9, "weekly"),
    ...courses.map(({ course }) => ({
      url: absoluteUrl(`/courses/${course.slug}`),
      lastModified: new Date(course.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    // An empty blog is noindex, so it is listed once it has a post.
    ...(posts.length ? [page("/blog", 0.8, "weekly")] : []),
    ...posts.map((p) => ({
      url: absoluteUrl(`/blog/${p.slug}`),
      lastModified: new Date(p.updated_at),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    page("/about", 0.6, "monthly"),
    page("/faq", 0.7, "monthly"),
    page("/learn/glossary", 0.6, "monthly"),
    page("/contact", 0.4, "yearly"),
    page("/terms", 0.2, "yearly"),
    page("/privacy", 0.2, "yearly"),
    page("/refunds", 0.3, "yearly"),
  ];
}
