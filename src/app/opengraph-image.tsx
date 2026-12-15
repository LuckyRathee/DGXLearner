import { ImageResponse } from "next/og";
import { OG_SIZE, OgWordmark, ogColors } from "@/components/og";
import { SHARE_IMAGE_ALT, SITE_URL } from "@/lib/seo";

export const alt = SHARE_IMAGE_ALT;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  const host = new URL(SITE_URL).host;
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
        <OgWordmark color={ogColors.ink} labelColor={ogColors.muted} scale={1.4} />
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", fontSize: 72, lineHeight: 1.1, letterSpacing: -1.5, maxWidth: 940 }}>
            Practical courses for the tech industry
          </div>
          <div style={{ width: 72, height: 6, background: ogColors.accent }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: ogColors.muted }}>
          <span>Video lessons · Projects · Progress tracking</span>
          <span>{host}</span>
        </div>
      </div>
    ),
    size,
  );
}
