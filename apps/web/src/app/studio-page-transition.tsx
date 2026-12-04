import { type ReactNode, ViewTransition } from "react";

export function StudioPageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      name="studio-page"
      default="none"
      enter="studio-page-swap"
      exit="studio-page-swap"
      share="studio-page-swap"
      update={{ "studio-nav": "studio-page-swap", default: "none" }}
    >
      {children}
    </ViewTransition>
  );
}
