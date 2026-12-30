import { cn } from "@thestariva/ui";
import { LayoutGrid, Settings } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "~/i18n/navigation";

const accountNavItems = [
  {
    href: "/dashboard",
    key: "overview",
    icon: LayoutGrid,
  },
  {
    href: "/dashboard/settings",
    key: "settings",
    icon: Settings,
  },
] as const;

export type AccountNavSection = (typeof accountNavItems)[number]["key"];

export function AccountNav({ active }: { active: AccountNavSection }) {
  const t = useTranslations("Dashboard.nav");

  return (
    <nav aria-label={t("label")} className="mb-5">
      <ul className="inline-flex max-w-full flex-wrap rounded-3xl bg-muted p-1">
        {accountNavItems.map((item) => {
          const isActive = item.key === active;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold transition-colors sm:px-5",
                  isActive
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
                transitionTypes={["studio-account-nav"]}
              >
                <item.icon aria-hidden="true" className="size-4 shrink-0" />
                {t(item.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
