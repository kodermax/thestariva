import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AuthLoading } from "~/app/studio-loading";
import { OTPForm } from "~/components/auth/otp-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth");
  return { title: t("otp.title") };
}

export default function OTPPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <OTPForm />
    </Suspense>
  );
}
