import type { Metadata } from "next";
import type { ReactNode } from "react";

/**
 * Settings are private account pages — keep them out of search results.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, googleBot: { index: false } },
};

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return children;
}
