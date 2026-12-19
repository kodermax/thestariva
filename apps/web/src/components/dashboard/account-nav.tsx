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
    <nav aria-label={t("label")} className="mb-[clamp(1.8rem,4vw,3rem)]">
      <ul className="flex flex-wrap gap-x-5 border-b border-border sm:gap-x-7">
        {accountNavItems.map((item) => {
          const isActive = item.key === active;

          return (
            <li key={item.href} className="-mb-px shrink-0">
              <Link
                href={item.href}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-2 border-b-2 border-transparent px-0.5 text-[0.86rem] font-semibold whitespace-nowrap transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none",
                  isActive
                    ? "border-primary text-foreground"
                    : "text-muted-foreground",
                )}
                transitionTypes={["studio-account-nav"]}
              >
                <item.icon
                  aria-hidden="true"
                  className={cn(
                    "size-4",
                    isActive ? "text-primary" : "text-muted-foreground",
                  )}
                />
                {t(item.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
