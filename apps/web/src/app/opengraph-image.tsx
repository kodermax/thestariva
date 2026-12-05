import { ImageResponse } from "next/og";
import { BrandMark, INK, LIME, MUTED, OLIVE } from "~/lib/brand";
import { SITE_NAME } from "~/lib/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${SITE_NAME} — step-by-step macramé video tutorials and printable PDF patterns`;

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        background: LIME,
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
          color: INK,
          display: "flex",
          fontSize: 32,
          letterSpacing: -1,
        }}
      >
        <BrandMark size={48} color={INK} />
        <span style={{ marginLeft: 16 }}>{SITE_NAME}</span>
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
        <span>Knot by knot.</span>
        <span style={{ color: OLIVE }}>Macramé masterclasses</span>
      </div>
      <div style={{ display: "flex", fontSize: 32, color: MUTED }}>
        HD video masterclasses · printable PDF patterns
      </div>
    </div>,
    { ...size },
  );
}
