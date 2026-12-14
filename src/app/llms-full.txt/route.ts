import { getPublishedCourses } from "@/lib/public-courses";
import { TEXT_HEADERS, llmsFullTxt } from "@/lib/llms";

export const revalidate = 3600;

export async function GET() {
  return new Response(llmsFullTxt(await getPublishedCourses()), { headers: TEXT_HEADERS });
}
