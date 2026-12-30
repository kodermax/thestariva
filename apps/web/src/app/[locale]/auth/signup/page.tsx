import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { AuthLoading } from "~/app/studio-loading";
import { UnifiedAuthForm } from "~/components/auth/unified-auth-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth");
  return { title: t("signUpTitle") };
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<AuthLoading />}>
      <UnifiedAuthForm mode="signup" />
    </Suspense>
  );
}
