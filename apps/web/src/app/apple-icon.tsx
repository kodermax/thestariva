import { ImageResponse } from "next/og";
import { BrandMark, INK, LIME } from "~/lib/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: INK,
        display: "flex",
        height: "100%",
        justifyContent: "center",
        width: "100%",
      }}
    >
      <BrandMark size={136} color={LIME} />
    </div>,
    { ...size },
  );
}
