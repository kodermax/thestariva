import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export function StudioLoading({ children }: { children: ReactNode }) {
  const t = useTranslations("ErrorPages");
  return (
    <div role="status">
      <span className="sr-only">{t("loading")}</span>
      <div aria-hidden="true" className="motion-safe:animate-pulse">
        {children}
      </div>
    </div>
  );
}

export function AuthLoading() {
  return (
    <StudioLoading>
      <div className="grid gap-5">
        <div className="h-12 w-3/4 rounded-xl bg-muted" />
        <div className="mb-3 h-10 rounded-xl bg-muted" />
        <div className="h-13 rounded-full bg-muted" />
        <div className="mt-7 h-13 rounded-2xl bg-muted" />
        <div className="h-13 rounded-full bg-clay" />
      </div>
    </StudioLoading>
  );
}

export function CourseLoading() {
  return (
    <StudioLoading>
      <div className="grid items-center gap-8 md:grid-cols-2">
        <div className="aspect-4/5 max-h-[60svh] rounded-3xl bg-muted" />
        <div className="grid gap-6">
          <div className="h-5 w-1/2 rounded-full bg-muted" />
          <div className="h-16 rounded-2xl bg-muted" />
          <div className="h-24 rounded-2xl bg-muted" />
          <div className="h-32 rounded-3xl bg-clay" />
        </div>
      </div>
    </StudioLoading>
  );
}
