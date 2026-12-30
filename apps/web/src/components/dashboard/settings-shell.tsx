import { ShieldCheck, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { StudioLoading } from "~/app/studio-loading";
import { Link } from "~/i18n/navigation";

export function SettingsShell({
  active,
  title,
  description,
  children,
}: {
  active: "profile" | "security";
  title: string;
  description: string;
  children: ReactNode;
}) {
  const t = useTranslations("Dashboard.settings");
  const itemClass = (selected: boolean) =>
    `flex min-h-12 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
      selected
        ? "bg-foreground text-background"
        : "bg-background/60 hover:bg-background"
    } [&_svg]:size-4 [&_svg]:shrink-0`;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10">
      <div className="grid gap-6 rounded-[2rem] bg-clay p-[clamp(1.25rem,3vw,2.75rem)] lg:sticky lg:top-24">
        <div className="@container grid max-w-2xl gap-4">
          <h1 className="text-balance font-serif text-[clamp(1.75rem,12cqi,3.5rem)] font-medium leading-[1.08] tracking-[-0.045em]">
            {title}
          </h1>
          <p className="text-[0.95rem] leading-relaxed text-foreground/80">
            {description}
          </p>
        </div>
        <nav aria-label={t("navigationLabel")} className="flex flex-wrap gap-2">
          <Link
            className={itemClass(active === "profile")}
            href="/dashboard/settings"
            aria-current={active === "profile" ? "page" : undefined}
          >
            <UserRound aria-hidden="true" /> {t("profileTab")}
          </Link>
          <Link
            className={itemClass(active === "security")}
            href="/dashboard/settings/security"
            aria-current={active === "security" ? "page" : undefined}
          >
            <ShieldCheck aria-hidden="true" /> {t("securityTab")}
          </Link>
        </nav>
      </div>
      {children}
    </div>
  );
}

export function SettingsCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid min-w-0 grid-cols-1 gap-6 rounded-3xl bg-muted p-[clamp(1.15rem,3vw,2.25rem)]">
      <div className="grid gap-2">
        <h2 className="text-2xl font-semibold leading-tight tracking-tight">
          {title}
        </h2>
        <p className="max-w-2xl text-[0.9rem] leading-[1.6] text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

export function SettingsSkeleton() {
  return (
    <StudioLoading>
      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
        <div className="h-52 rounded-[2rem] bg-clay" />
        <div className="h-96 rounded-3xl bg-muted" />
      </div>
    </StudioLoading>
  );
}
