import { ImageResponse } from "next/og";
import { BrandMark, INK, LIME } from "~/lib/brand";

export const contentType = "image/png";

const sizes = [
  { id: "32", width: 32, height: 32 },
  { id: "192", width: 192, height: 192 },
  { id: "512", width: 512, height: 512 },
];

export function generateImageMetadata() {
  return sizes.map(({ id, width, height }) => ({
    id,
    contentType,
    size: { width, height },
  }));
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const iconId = await id;
  const size = sizes.find((s) => s.id === iconId) ?? {
    id: "32",
    width: 32,
    height: 32,
  };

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
      <BrandMark size={size.width * 0.76} color={LIME} />
    </div>,
    { width: size.width, height: size.height },
  );
}
