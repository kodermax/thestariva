import { isAdmin } from "@thestariva/auth/roles";
import { paths } from "@thestariva/config";
import {
  Sidebar,
  SidebarContent,
  SidebarInset,
  SidebarProvider,
  Skeleton,
} from "@thestariva/ui";
import { locale as rootLocale } from "next/root-params";
import { type ReactNode, Suspense } from "react";
import { getSession } from "~/auth/server";
import { AppSidebar } from "~/components/sidebar";
import { redirect } from "~/i18n/navigation";
import { routing } from "~/i18n/routing";

/**
 * The shell (sidebar frame, page slot) is static and prerendered; only the
 * session-dependent sidebar streams in. Reading the session at the layout's
 * top level would hold every dashboard page behind the request.
 * @see https://nextjs.org/docs/app/guides/authentication-with-cache-components
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <Suspense fallback={<SidebarSkeleton />}>
        <SessionSidebar />
      </Suspense>
      <SidebarInset>{children}</SidebarInset>
    </SidebarProvider>
  );
}

async function SessionSidebar() {
  const session = await getSession();
  const user = session?.user;
  // proxy.ts already redirects without a session cookie; this enforces it.
  if (!user) {
    return redirect({
      href: paths.auth.login,
      locale: (await rootLocale()) ?? routing.defaultLocale,
    });
  }

  return (
    <AppSidebar
      user={{
        name: user.name,
        email: user.email,
        avatar: user.image || "",
        isAdmin: isAdmin(user),
      }}
    />
  );
}

// Fixed widths: shadcn's SidebarMenuSkeleton uses Math.random(), which can't
// be part of the prerendered static shell.
function SidebarSkeleton() {
  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="gap-2 p-2">
        {["h-4 w-[70%]", "h-4 w-[55%]", "h-4 w-[80%]", "h-4 w-[60%]"].map(
          (className) => (
            <div key={className} className="flex h-8 items-center gap-2 px-2">
              <Skeleton className="size-4 rounded-md" />
              <Skeleton className={className} />
            </div>
          ),
        )}
      </SidebarContent>
    </Sidebar>
  );
}
