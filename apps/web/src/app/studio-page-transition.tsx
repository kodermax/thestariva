import { type ReactNode, ViewTransition } from "react";

const navigationTransitionClasses = {
  "studio-account-nav": "studio-account-swap",
  "studio-nav": "studio-page-swap",
  default: "studio-page-swap",
} as const;

export function StudioPageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      name="studio-page"
      default="none"
      enter={navigationTransitionClasses}
      exit={navigationTransitionClasses}
      share={navigationTransitionClasses}
      update={{
        "studio-account-nav": "studio-account-swap",
        "studio-nav": "studio-page-swap",
        default: "none",
      }}
    >
      {children}
    </ViewTransition>
  );
}
