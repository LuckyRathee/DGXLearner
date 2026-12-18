import { ImageResponse } from "next/og";
import { OG_SIZE, OgWordmark, ogColors } from "@/components/og";
import { courseFacts, structureLabel } from "@/lib/course-facts";
import { getPublishedCourse } from "@/lib/public-courses";

export const alt = "Course on DGX Learner by DGXai";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

/** Styled like the typographic <Cover>: dark panel, small label, title, short orange rule. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublishedCourse(slug);
  const title = data?.course.title ?? "DGX Learner course";
  const facts = data ? courseFacts(data.course, data.curriculum) : null;
  const long = title.length > 48;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: ogColors.theater,
          color: "#ffffff",
        }}
      >
        <span style={{ fontSize: 24, letterSpacing: 3, textTransform: "uppercase", color: ogColors.faint }}>DGX Learner · Course</span>
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <div style={{ display: "flex", fontSize: long ? 60 : 76, lineHeight: 1.1, letterSpacing: -1.5, maxWidth: 1000 }}>{title}</div>
          <div style={{ width: 72, height: 6, background: ogColors.accent }} />
          {facts ? (
            <div style={{ display: "flex", gap: 32, fontSize: 30, color: "#d3cfc6" }}>
              <span>{structureLabel(facts)}</span>
              <span style={{ color: "#ffffff" }}>{facts.price}</span>
            </div>
          ) : null}
        </div>
        <OgWordmark color="#ffffff" labelColor={ogColors.faint} />
      </div>
    ),
    size,
  );
}
