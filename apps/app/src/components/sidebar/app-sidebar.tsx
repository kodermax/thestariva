"use client";

import {
  IconDashboard,
  IconInnerShadowTop,
  IconSettings,
  IconUsers,
  IconVideo,
} from "@tabler/icons-react";
import { APP_CONFIG, paths } from "@thestariva/config";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@thestariva/ui";
import { useTranslations } from "next-intl";
import type * as React from "react";
import { NavMain, NavSecondary, NavUser } from "~/components/sidebar";
import { Link } from "~/i18n/navigation";

export function AppSidebar({
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  user: { name: string; email: string; avatar: string; isAdmin?: boolean };
}) {
  const t = useTranslations("Navigation");
  const mainItems = [
    {
      title: t("dashboard"),
      url: paths.dashboard.root,
      icon: IconDashboard,
    },
  ];
  const secondaryItems = [
    ...(user.isAdmin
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
        ]
      : []),
    { title: t("settings"), url: paths.settings.root, icon: IconSettings },
  ];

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
        <NavMain items={mainItems} />
        <NavSecondary items={secondaryItems} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
