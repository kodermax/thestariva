import { GoogleAnalytics } from "@next/third-parties/google";
import { isAdmin } from "@thestariva/auth/roles";
import { APP_CONFIG, env, paths } from "@thestariva/config";
import {
  cn,
  Sidebar,
  SidebarContent,
  SidebarInset,
  SidebarProvider,
  Skeleton,
  Toaster,
} from "@thestariva/ui";
import type { Metadata, Route, Viewport } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { getSession } from "~/auth/server";
import { AdminSidebar } from "~/components/admin/admin-sidebar";
import { AttributionTracker } from "~/components/analytics/attribution-tracker";
import { ORPCReactProvider } from "~/orpc/react";

import "~/app/styles.css";

export const metadata: Metadata = {
  title: {
    default: "Админка",
    template: `%s | ${APP_CONFIG.name}`,
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "white",
};

const geistSans = Geist({
  subsets: ["latin", "cyrillic"],
  variable: "--font-geist-sans",
});
const geistMono = Geist_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-geist-mono",
});
const display = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  variable: "--font-playfair-display",
});

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body
        className={cn(
          "bg-background text-foreground min-h-screen font-sans antialiased",
          geistSans.variable,
          geistMono.variable,
          display.variable,
        )}
      >
        {(env.VERCEL_ENV ?? env.NODE_ENV) === "production" ? (
          <GoogleAnalytics gaId="G-8S6065Y07H" />
        ) : null}
        <ORPCReactProvider>
          <AttributionTracker />
          <SidebarProvider>
            <Suspense fallback={<AdminSidebarSkeleton />}>
              <SessionAdminSidebar />
            </Suspense>
            <SidebarInset>{children}</SidebarInset>
          </SidebarProvider>
          <Toaster />
        </ORPCReactProvider>
      </body>
    </html>
  );
}

async function SessionAdminSidebar() {
  const session = await getSession();
  const user = session?.user;

  if (!user) {
    redirect(paths.auth.login);
  }
  if (!isAdmin(user)) {
    redirect(paths.dashboard.root as Route);
  }

  return (
    <AdminSidebar
      user={{
        name: user.name,
        email: user.email,
        avatar: user.image || "",
      }}
    />
  );
}

function AdminSidebarSkeleton() {
  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="gap-2 p-2">
        {["h-4 w-[70%]", "h-4 w-[55%]", "h-4 w-[80%]"].map((className) => (
          <div key={className} className="flex h-8 items-center gap-2 px-2">
            <Skeleton className="size-4 rounded-md" />
            <Skeleton className={className} />
          </div>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
