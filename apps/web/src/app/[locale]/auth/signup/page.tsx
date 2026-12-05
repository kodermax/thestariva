import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { UnifiedAuthForm } from "~/components/auth/unified-auth-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Auth");
  return { title: t("signUpTitle") };
}

export default function SignUpPage() {
  return <UnifiedAuthForm mode="signup" />;
}
