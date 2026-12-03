"use client";

import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@acme/ui";
import { Badge } from "@acme/ui/reui/badge";
import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react";
import { useFormatter, useTranslations } from "next-intl";

const metrics = {
  totalRevenue: { value: 1250, change: 0.125 },
  newCustomers: { value: 1234, change: -0.2 },
  activeAccounts: { value: 45678, change: 0.125 },
  growthRate: { value: 0.045, change: 0.045 },
} as const;

export function SectionCards() {
  const t = useTranslations("Dashboard.cards");
  const format = useFormatter();
  const formatRevenue = (value: number) =>
    format.number(value, { style: "currency", currency: "RUB" });
  const formatChange = (value: number) =>
    format.number(value, {
      style: "percent",
      maximumFractionDigits: 1,
      signDisplay: "always",
    });
  const formatPercent = (value: number) =>
    format.number(value, { style: "percent", maximumFractionDigits: 1 });

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>{t("totalRevenue")}</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatRevenue(metrics.totalRevenue.value)}
          </CardTitle>
          <CardAction>
            <Badge variant="success-light">
              <IconTrendingUp />
              {formatChange(metrics.totalRevenue.change)}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {t("growthThisMonth")} <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            {t("visitorsLastSixMonths")}
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>{t("newCustomers")}</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {format.number(metrics.newCustomers.value)}
          </CardTitle>
          <CardAction>
            <Badge variant="destructive-light">
              <IconTrendingDown />
              {formatChange(metrics.newCustomers.change)}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {t("downForPeriod")} <IconTrendingDown className="size-4" />
          </div>
          <div className="text-muted-foreground">
            {t("acquisitionNeedsAttention")}
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>{t("activeAccounts")}</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {format.number(metrics.activeAccounts.value)}
          </CardTitle>
          <CardAction>
            <Badge variant="success-light">
              <IconTrendingUp />
              {formatChange(metrics.activeAccounts.change)}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {t("strongUserRetention")} <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            {t("engagementExceedsTargets")}
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>{t("growthRate")}</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatPercent(metrics.growthRate.value)}
          </CardTitle>
          <CardAction>
            <Badge variant="success-light">
              <IconTrendingUp />
              {formatChange(metrics.growthRate.change)}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            {t("steadyPerformanceIncrease")}{" "}
            <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            {t("meetsGrowthProjections")}
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
