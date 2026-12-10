"use client";

import { Monitor, Smartphone } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import { FormError } from "~/components/auth/shared";
import { useRouter } from "~/i18n/navigation";
import { revokeSessionAction } from "~/lib/account-settings-actions";
import { formatDateTime } from "~/lib/datetime";
import { SettingsCard } from "./settings-shell";

export type SessionListItem = {
  id: string;
  current: boolean;
  device: string;
  mobile: boolean;
  location?: string;
  /** When the sign-in happened, as an ISO instant. */
  signedInAt: string;
  /** The same instant in UTC, for the server render and hydration. */
  signedInAtLabel: string;
};

const subscribeToNothing = () => () => {};

/** False on the server and during hydration, true in the interactive browser. */
function useIsHydrated() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

function SessionRow({
  item,
  onRevoked,
}: {
  item: SessionListItem;
  onRevoked: () => void;
}) {
  const t = useTranslations("Dashboard.settings.sessions");
  const locale = useLocale();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<"current" | "unauthorized" | "generic">();
  const Icon = item.mobile ? Smartphone : Monitor;
  // The server cannot know the viewer's clock, so it sends UTC; the browser
  // restates the moment in the viewer's own zone right after hydration.
  const signedInAt = useIsHydrated()
    ? formatDateTime(item.signedInAt, locale)
    : item.signedInAtLabel;

  async function revoke() {
    setLoading(true);
    setError(undefined);
    try {
      const result = await revokeSessionAction(item.id);
      if (result.status === "error") {
        setError(result.reason);
        return;
      }
      onRevoked();
      router.refresh();
    } catch {
      setError("generic");
    } finally {
      setLoading(false);
    }
  }

  return (
    <li className="grid gap-3 border-t border-border py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-background text-muted-foreground [&_svg]:size-4">
            <Icon aria-hidden="true" />
          </span>
          <div className="grid min-w-0 gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[0.92rem] font-semibold">{item.device}</h3>
              {item.current ? (
                <span className="rounded-full border border-primary/30 bg-primary/8 px-2 py-0.5 text-[0.7rem] font-semibold text-primary">
                  {t("current")}
                </span>
              ) : null}
            </div>
            <p className="text-[0.8rem] leading-[1.45] text-muted-foreground">
              {item.location ?? t("unknownLocation")} ·{" "}
              {t("signedIn", { time: signedInAt })}
            </p>
          </div>
        </div>
        {!item.current ? (
          <button
            type="button"
            className="studio-button studio-button-sm studio-outline"
            onClick={revoke}
            disabled={loading}
          >
            {loading ? t("revoking") : t("revoke")}
          </button>
        ) : null}
      </div>
      {error ? <FormError>{t(`errors.${error}`)}</FormError> : null}
    </li>
  );
}

export function ActiveSessionsCard({ items }: { items: SessionListItem[] }) {
  const t = useTranslations("Dashboard.settings.sessions");
  const [revoked, setRevoked] = useState(false);
  return (
    <SettingsCard title={t("title")} description={t("description")}>
      {revoked ? (
        <p
          className="rounded-[0.55rem] border border-primary/30 bg-primary/8 px-[0.95rem] py-3 text-[0.85rem] leading-normal text-primary"
          role="status"
        >
          {t("revoked")}
        </p>
      ) : null}
      {items.length > 0 ? (
        <ul className="grid">
          {items.map((item) => (
            <SessionRow
              key={item.id}
              item={item}
              onRevoked={() => setRevoked(true)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-[0.88rem] text-muted-foreground">{t("empty")}</p>
      )}
    </SettingsCard>
  );
}
