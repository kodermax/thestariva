import { ArrowLeft, ShieldCheck, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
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
    `flex min-h-11 items-center gap-2 rounded-full border px-4 text-[0.84rem] font-semibold transition-colors duration-150 ${
      selected
        ? "border-foreground bg-foreground text-background"
        : "border-border bg-background text-muted-foreground hover:border-foreground/35 hover:text-foreground"
    } [&_svg]:size-4`;

  return (
    <div className="grid max-w-4xl gap-[clamp(2rem,4vw,3.25rem)]">
      <div className="grid gap-6 border-b border-border pb-[clamp(1.8rem,4vw,3rem)]">
        <Link className="studio-text-link w-fit" href="/dashboard">
          <ArrowLeft aria-hidden="true" /> {t("backToDashboard")}
        </Link>
        <div className="grid max-w-2xl gap-4">
          <p className="studio-kicker">{t("kicker")}</p>
          <h1 className="studio-destination-title">{title}</h1>
          <p className="studio-intro">{description}</p>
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
    <section className="grid gap-5 border border-border bg-muted/60 p-[clamp(1.2rem,3vw,2rem)]">
      <div className="grid gap-2">
        <h2 className="font-serif text-[1.55rem] leading-tight font-[560] tracking-[-0.02em]">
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
    <div className="grid max-w-4xl gap-8" aria-hidden="true">
      <div className="h-36 animate-pulse rounded-[0.35rem] bg-muted" />
      <div className="h-96 animate-pulse rounded-[0.35rem] bg-muted" />
    </div>
  );
}
