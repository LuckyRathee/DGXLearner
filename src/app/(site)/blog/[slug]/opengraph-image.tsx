import { ImageResponse } from "next/og";
import { OG_SIZE, OgWordmark, ogColors } from "@/components/og";
import { getPublishedPosts } from "@/lib/posts";

export const alt = "Article on the DGX Learner blog by DGXai";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = (await getPublishedPosts()).find((p) => p.slug === slug);
  const title = post?.title ?? "DGX Learner blog";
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
          background: ogColors.paper,
          color: ogColors.ink,
        }}
      >
        <span style={{ fontSize: 24, letterSpacing: 3, textTransform: "uppercase", color: ogColors.accent }}>{post?.topic || "Blog"}</span>
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <div style={{ display: "flex", fontSize: title.length > 90 ? 50 : title.length > 48 ? 60 : 76, lineHeight: 1.12, letterSpacing: -1.5, maxWidth: 1030 }}>{title}</div>
          <div style={{ width: 72, height: 6, background: ogColors.accent }} />
        </div>
        <OgWordmark color={ogColors.ink} labelColor={ogColors.muted} />
      </div>
    ),
    size,
  );
}
