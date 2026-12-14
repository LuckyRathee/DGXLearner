/* Building blocks for next/og ImageResponse images (Satori: flexbox and inline styles only). */

export const OG_SIZE = { width: 1200, height: 630 };

export const ogColors = {
  paper: "#f7f6f3",
  ink: "#161616",
  muted: "#5e5b55",
  faint: "#8f8b84",
  accent: "#d9480f",
  theater: "#141414",
};

/** The DGXAI mark, same paths as LogoMark in components/ui.tsx. */
export function OgMark({ height, color }: { height: number; color: string }) {
  return (
    <svg width={Math.round((height * 303) / 171)} height={height} viewBox="0 0 303 171">
      <path fill={color} fillRule="evenodd" d="M0 0H130L186 55L242 0H303L217 85.5L303 171H242L186 116L130 171H0Z M42 43H114L156 85.5L114 128H42Z" />
      <path fill={ogColors.accent} d="M244 85.5H303V143Z" />
    </svg>
  );
}

export function OgWordmark({ color, labelColor, scale = 1 }: { color: string; labelColor: string; scale?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 * scale }}>
      <OgMark height={30 * scale} color={color} />
      <div style={{ display: "flex", alignItems: "baseline", gap: 14 * scale }}>
        <span style={{ fontSize: 34 * scale, color, letterSpacing: -0.5 }}>DGXAI</span>
        <span style={{ fontSize: 20 * scale, color: labelColor, letterSpacing: 3, textTransform: "uppercase" }}>Learner</span>
      </div>
    </div>
  );
}
