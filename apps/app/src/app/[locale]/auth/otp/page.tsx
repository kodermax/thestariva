import { APP_CONFIG, paths } from "@thestariva/config";
import { GalleryVerticalEnd } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { OTPForm } from "~/components/auth";
import { Link } from "~/i18n/navigation";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return { title: t("otpTitle"), description: t("otpDescription") };
}

export default function OTPPage() {
  return (
    <div className="bg-muted flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="flex w-full max-w-xs flex-col gap-6">
        <Link
          href={paths.dashboard.root}
          className="flex items-center gap-2 self-center font-medium"
        >
          <div className="bg-primary text-primary-foreground flex size-6 items-center justify-center rounded-md">
            <GalleryVerticalEnd className="size-4" aria-label="Company logo" />
          </div>
          {APP_CONFIG.name}
        </Link>
        <Suspense fallback={null}>
          <OTPForm />
        </Suspense>
      </div>
    </div>
  );
}
