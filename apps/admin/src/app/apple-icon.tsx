import { APP_CONFIG } from "@thestariva/config";
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: "black",
        color: "white",
        display: "flex",
        fontSize: 100,
        fontWeight: 700,
        height: "100%",
        justifyContent: "center",
        width: "100%",
      }}
    >
      {APP_CONFIG.shortName.charAt(0)}
    </div>,
    { ...size },
  );
}
