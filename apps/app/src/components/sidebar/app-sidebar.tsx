"use client";

import { APP_CONFIG, paths } from "@acme/config";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@acme/ui";
import {
  IconChartBar,
  IconDashboard,
  IconDatabase,
  IconFileWord,
  IconFolder,
  IconInnerShadowTop,
  IconListDetails,
  IconReport,
  IconSettings,
  IconUsers,
  IconVideo,
} from "@tabler/icons-react";
import type * as React from "react";
import {
  NavDocuments,
  NavMain,
  NavSecondary,
  NavUser,
} from "~/components/sidebar";
import { Link } from "~/i18n/navigation";
import {
  type NavigationTranslations,
  useNavigationTranslations,
} from "~/i18n/use-navigation-translations";

function getData(t: NavigationTranslations) {
  return {
    navMain: [
      {
        title: t("dashboard"),
        url: paths.dashboard.root,
        icon: IconDashboard,
        isActive: true,
        items: [
          { title: t("overview"), url: paths.dashboard.root },
          { title: t("analytics"), url: "#" },
          { title: t("reports"), url: "#" },
        ],
      },
      {
        title: t("lifecycle"),
        url: "#",
        icon: IconListDetails,
        items: [
          { title: t("active"), url: "#" },
          { title: t("archive"), url: "#" },
        ],
      },
      {
        title: t("analytics"),
        url: "#",
        icon: IconChartBar,
        items: [
          { title: t("overview"), url: "#" },
          { title: t("trends"), url: "#" },
        ],
      },
      {
        title: t("projects"),
        url: "#",
        icon: IconFolder,
        items: [
          { title: t("activeProjects"), url: "#" },
          { title: t("archive"), url: "#" },
        ],
      },
      {
        title: t("team"),
        url: "#",
        icon: IconUsers,
        items: [
          { title: t("members"), url: "#" },
          { title: t("roles"), url: "#" },
        ],
      },
    ],
    navSecondary: [
      { title: t("settings"), url: paths.settings.root, icon: IconSettings },
    ],
    documents: [
      { name: t("dataLibrary"), url: "#", icon: IconDatabase },
      { name: t("reports"), url: "#", icon: IconReport },
      { name: t("wordAssistant"), url: "#", icon: IconFileWord },
    ],
  };
}

export function AppSidebar({
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  user: { name: string; email: string; avatar: string; isAdmin?: boolean };
}) {
  const t = useNavigationTranslations();
  const data = getData(t);
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link href={paths.dashboard.root} />}
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <IconInnerShadowTop className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">
                  {APP_CONFIG.name}
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavDocuments items={data.documents} />
        <NavSecondary
          items={
            user.isAdmin
              ? [
                  {
                    title: "Админ — пользователи",
                    url: paths.admin.users,
                    icon: IconUsers,
                  },
                  {
                    title: "Админ — мастер-классы",
                    url: paths.admin.masterclasses,
                    icon: IconVideo,
                  },
                  ...data.navSecondary,
                ]
              : data.navSecondary
          }
          className="mt-auto"
        />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
