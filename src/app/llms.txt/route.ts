import { getPublishedCourses } from "@/lib/public-courses";
import { TEXT_HEADERS, llmsTxt } from "@/lib/llms";

export const revalidate = 3600;

export async function GET() {
  return new Response(llmsTxt(await getPublishedCourses()), { headers: TEXT_HEADERS });
}
