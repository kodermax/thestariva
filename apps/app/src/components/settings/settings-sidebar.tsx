"use client";

import { paths } from "@thestariva/config";
import { cn } from "@thestariva/ui";
import { Circle, KeyRound, User } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "~/i18n/navigation";

const sidebarNavItems = [
  {
    key: "profile",
    href: paths.settings.profile,
    icon: User,
  },
  {
    key: "account",
    href: paths.settings.root,
    icon: Circle,
  },
  {
    key: "security",
    href: paths.settings.security,
    icon: KeyRound,
  },
];

export function SettingsSidebar() {
  const t = useTranslations("Settings");
  const pathname = usePathname();

  return (
    <nav className="flex flex-col space-y-1">
      {sidebarNavItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent",
            pathname === item.href
              ? "bg-accent text-foreground"
              : "text-foreground",
          )}
        >
          <item.icon className="h-4 w-4" />
          {t(item.key)}
        </Link>
      ))}
    </nav>
  );
}
