import { getPublishedPosts } from "@/lib/posts";
import { getPublishedCourses } from "@/lib/public-courses";
import { TEXT_HEADERS, llmsTxt } from "@/lib/llms";

export const revalidate = 3600;

export async function GET() {
  const [courses, posts] = await Promise.all([getPublishedCourses(), getPublishedPosts()]);
  return new Response(llmsTxt(courses, posts), { headers: TEXT_HEADERS });
}
