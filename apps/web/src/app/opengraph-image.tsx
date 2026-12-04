import { ImageResponse } from "next/og";
import { BrandMark, CLAY, CREAM, INK, MUTED } from "~/lib/brand";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt =
  "TheStariva — step-by-step macramé video tutorials and printable PDF patterns";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        background: CREAM,
        color: INK,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        justifyContent: "space-between",
        padding: "64px 80px",
        width: "100%",
      }}
    >
      <div
        style={{
          alignItems: "center",
          color: CLAY,
          display: "flex",
          fontSize: 32,
          letterSpacing: 8,
        }}
      >
        <BrandMark size={48} color={CLAY} />
        <span style={{ marginLeft: 20 }}>THESTARIVA</span>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 88,
          fontWeight: 600,
          letterSpacing: -3,
          lineHeight: 1.05,
        }}
      >
        <span>Modern Macramé</span>
        <span style={{ color: CLAY }}>Video Tutorials</span>
      </div>
      <div style={{ display: "flex", fontSize: 32, color: MUTED }}>
        HD video masterclasses · printable PDF patterns
      </div>
    </div>,
    { ...size },
  );
}
