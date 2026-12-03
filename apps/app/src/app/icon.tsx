import { APP_CONFIG } from "@acme/config";
import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: "black",
        color: "white",
        display: "flex",
        fontSize: 20,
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
