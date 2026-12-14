import type { MetadataRoute } from "next";
import { getPublishedCourses } from "@/lib/public-courses";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

// "/" is left out on purpose: it redirects (to /courses, or /home when signed in), and sitemaps
// should list only pages that answer 200.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await getPublishedCourses();
  const page = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]) => ({
    url: absoluteUrl(path),
    changeFrequency,
    priority,
  });
  return [
    page("/courses", 1, "weekly"),
    ...courses.map(({ course }) => ({
      url: absoluteUrl(`/courses/${course.slug}`),
      lastModified: new Date(course.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.9,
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
