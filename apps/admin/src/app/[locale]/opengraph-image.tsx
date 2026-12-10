import { APP_CONFIG } from "@thestariva/config";
import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { routing } from "~/i18n/routing";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return new ImageResponse(
    <div
      style={{
        background: "linear-gradient(135deg, #09090b 0%, #18181b 100%)",
        color: "white",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        justifyContent: "center",
        padding: 80,
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          fontSize: 72,
          fontWeight: 700,
          letterSpacing: -2,
          lineHeight: 1.1,
        }}
      >
        {t("title")}
      </div>
      <div
        style={{
          color: "#a1a1aa",
          display: "flex",
          fontSize: 32,
          lineHeight: 1.4,
          marginTop: 24,
        }}
      >
        {t("description")}
      </div>
      <div
        style={{
          color: "#71717a",
          display: "flex",
          fontSize: 24,
          marginTop: 48,
        }}
      >
        {APP_CONFIG.url.replace(/^https?:\/\//, "")}
      </div>
    </div>,
    { ...size },
  );
}
