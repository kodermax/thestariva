import { paths } from "@thestariva/config";
import { Badge, Button, cn, Skeleton } from "@thestariva/ui";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminSiteHeader } from "~/components/admin/admin-site-header";
import { formatDateTime } from "~/lib/user-insights";
import { api } from "~/orpc/server";

export const metadata: Metadata = {
  title: "Обзор",
  robots: { index: false, follow: false },
};

type Overview = Awaited<ReturnType<typeof api.admin.stats.overview>>;
type Attention = Awaited<ReturnType<typeof api.admin.stats.attention>>;
type Activity = Awaited<ReturnType<typeof api.admin.stats.activity>>;
type AttentionItem = Attention["items"][number];

export default function AdminPage() {
  return (
    <>
      <AdminSiteHeader title="Обзор" />
      <div className="min-h-full flex-1 bg-studio-paper">
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent />
        </Suspense>
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-6 px-4 py-5 lg:px-6">
      <Skeleton className="h-20 w-full rounded-3xl" />
      <Skeleton className="h-32 w-full rounded-3xl" />
      <Skeleton className="h-72 w-full rounded-3xl" />
      <div className="grid gap-6 xl:grid-cols-3">
        <Skeleton className="h-96 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const [overview, attention, activity] = await Promise.all([
    api.admin.stats.overview(),
    api.admin.stats.attention(),
    api.admin.stats.activity(),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-6 px-4 py-5 lg:px-6 lg:py-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-4xl leading-tight text-studio-ink">
            Операционный центр
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
            Сначала — то, что требует вмешательства, затем состояние каталога,
            пользователей и доступов. Статистика просмотров здесь не
            используется.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="border-studio-line bg-studio-cotton"
            render={<Link href={paths.admin.users} />}
          >
            Пользователи
          </Button>
          <Button
            className="bg-studio-thread text-white hover:bg-studio-thread/90"
            render={<Link href={paths.admin.masterclassNew} />}
          >
            Новый мастер-класс
          </Button>
        </div>
      </div>

      <MetricsStrip overview={overview} />
      <AttentionSection attention={attention} />

      <div className="grid gap-6 xl:grid-cols-[1.12fr_0.94fr_0.94fr]">
        <ContentSection activity={activity} overview={overview} />
        <AudienceSection activity={activity} />
        <AccessSection activity={activity} overview={overview} />
      </div>
    </div>
  );
}

function MetricsStrip({ overview }: { overview: Overview }) {
  const hlsInWork = overview.lessons.processing + overview.lessons.uploading;
  const auxMediaReady =
    overview.media.audioTracks.ready + overview.media.subtitleTracks.ready;
  const auxMediaInWork =
    overview.media.audioTracks.processing +
    overview.media.audioTracks.uploading +
    overview.media.subtitleTracks.processing +
    overview.media.subtitleTracks.uploading;
  const auxMediaProblems =
    overview.media.audioTracks.failed + overview.media.subtitleTracks.failed;
  const pipelineModeLabel =
    overview.mediaPipeline.mode === "local"
      ? "локальный worker"
      : overview.mediaPipeline.mode === "trigger"
        ? "Trigger.dev"
        : "внутри приложения";

  const metrics = [
    {
      label: "Пользователи",
      value: formatNumber(overview.users.total),
      detail: `+${formatNumber(overview.users.newLast7Days)} за 7 дней`,
    },
    {
      label: "Мастер-классы",
      value: formatNumber(overview.masterclasses.published),
      detail: `${formatNumber(overview.masterclasses.drafts)} в черновиках`,
    },
    {
      label: "HLS готово",
      value: formatNumber(overview.lessons.ready),
      detail: `в работе: ${formatNumber(hlsInWork)} · ошибки: ${formatNumber(overview.lessons.failed)} · режим: ${pipelineModeLabel}`,
      tone: overview.lessons.failed > 0 ? "problem" : undefined,
    },
    {
      label: "Аудио и субтитры",
      value: formatNumber(auxMediaReady),
      detail: `в работе: ${formatNumber(auxMediaInWork)} · ошибки: ${formatNumber(auxMediaProblems)}`,
      tone: auxMediaProblems > 0 ? "problem" : undefined,
    },
    {
      label: "Доступы",
      value: formatNumber(overview.activationCodes.redeemed),
      detail: `не отправлено: ${formatNumber(overview.activationCodes.unsent)}`,
      tone: overview.activationCodes.unsent > 0 ? "warning" : undefined,
    },
    {
      label: "Продажи за 30 дней",
      value: formatNumber(overview.boostySales.last30Days),
      detail: formatRub(overview.boostySales.revenueRubLast30Days),
    },
  ];

  return (
    <section
      aria-label="Ключевые показатели"
      className="overflow-hidden rounded-[1.5rem] border border-studio-line bg-studio-line shadow-[0_16px_50px_rgba(23,35,31,0.05)]"
    >
      <dl className="grid gap-px sm:grid-cols-2 xl:grid-cols-6">
        {metrics.map((metric) => (
          <div key={metric.label} className="bg-studio-cotton p-5">
            <dt className="text-sm text-muted-foreground">{metric.label}</dt>
            <dd className="mt-2 font-display text-4xl leading-none text-studio-ink">
              {metric.value}
            </dd>
            <dd
              className={cn(
                "mt-2 text-xs leading-5 text-muted-foreground",
                metric.tone === "problem" && "text-destructive",
                metric.tone === "warning" && "text-studio-gold",
              )}
            >
              {metric.detail}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const attentionKindLabels: Record<AttentionItem["kind"], string> = {
  "lesson-video-failed": "HLS",
  "lesson-video-stuck": "HLS",
  "lesson-upload-stale": "Загрузка",
  "audio-track-failed": "Аудио",
  "subtitle-track-failed": "Субтитры",
  "activation-code-unsent": "Доступ",
  "masterclass-no-ready-lessons": "Контент",
  "masterclass-missing-cover": "Контент",
  "masterclass-missing-boosty-url": "Контент",
};

function AttentionSection({ attention }: { attention: Attention }) {
  return (
    <section className="overflow-hidden rounded-[1.5rem] border border-studio-line bg-studio-cotton shadow-[0_16px_50px_rgba(23,35,31,0.06)]">
      <div className="flex flex-col gap-2 border-b border-studio-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-3xl text-studio-ink">
            Требуют внимания
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Очередь объектов, которые нужно исправить или проверить вручную.
          </p>
        </div>
        <Badge variant={attention.total > 0 ? "destructive" : "secondary"}>
          {attention.total}
        </Badge>
      </div>

      {attention.items.length === 0 ? (
        <p className="px-5 py-8 text-sm leading-6 text-muted-foreground">
          Сейчас проблем нет: медиа обрабатывается штатно, письма отправлены, а
          опубликованные мастер-классы заполнены.
        </p>
      ) : (
        <div className="divide-y divide-studio-line">
          {attention.items.map((item) => (
            <Link
              key={item.id}
              href={attentionHref(item)}
              className="group relative grid gap-3 px-5 py-4 transition-colors hover:bg-studio-thread-soft/35 md:grid-cols-[110px_minmax(0,1fr)_150px]"
            >
              <span
                className={cn(
                  "absolute inset-y-4 left-0 w-1 rounded-full",
                  item.severity === "error"
                    ? "bg-destructive"
                    : "bg-studio-gold",
                )}
                aria-hidden
              />
              <div className="flex items-start">
                <Badge
                  variant="outline"
                  className="border-studio-line bg-white/45"
                >
                  {attentionKindLabels[item.kind]}
                </Badge>
              </div>
              <div className="min-w-0">
                <div className="font-medium text-studio-ink group-hover:underline">
                  {item.title}
                </div>
                <div className="mt-1 text-sm leading-5 text-muted-foreground">
                  {item.description}
                </div>
              </div>
              <div className="text-sm text-muted-foreground md:text-right">
                <div>{formatDateTime(item.occurredAt)}</div>
                <div className="mt-1 font-medium text-studio-thread group-hover:underline">
                  Открыть
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function ContentSection({
  activity,
  overview,
}: {
  activity: Activity;
  overview: Overview;
}) {
  return (
    <DashboardPanel
      title="Состояние контента"
      description="Что менялось и какие черновики ещё не готовы."
      actionHref={paths.admin.masterclasses}
      actionLabel="Все мастер-классы"
    >
      <div className="flex h-full flex-col gap-6 p-5">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-studio-line text-center">
          <div className="bg-white/35 p-3">
            <div className="font-display text-2xl text-studio-ink">
              {formatNumber(overview.masterclasses.free)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">бесплатных</div>
          </div>
          <div className="bg-white/35 p-3">
            <div className="font-display text-2xl text-studio-ink">
              {formatNumber(overview.masterclasses.paid)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">платных</div>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-studio-ink">
            Недавно изменённые
          </h3>
          <div className="mt-2 divide-y divide-studio-line">
            {activity.content.recentMasterclasses.map((masterclass) => (
              <Link
                key={masterclass.id}
                href={paths.admin.masterclass(masterclass.id)}
                className="flex items-center justify-between gap-3 py-3 hover:bg-studio-thread-soft/25"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-studio-ink">
                    {masterclass.title}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {formatLessons(masterclass.lessonsCount)} ·{" "}
                    {formatDateTime(
                      masterclass.updatedAt ?? masterclass.createdAt,
                    )}
                  </div>
                </div>
                <Badge
                  variant={
                    masterclass.status === "published" ? "default" : "secondary"
                  }
                >
                  {masterclass.status === "published"
                    ? "опубликован"
                    : "черновик"}
                </Badge>
              </Link>
            ))}
            {activity.content.recentMasterclasses.length === 0 ? (
              <EmptyLine text="Мастер-классов пока нет." />
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-studio-ink">
            Черновики требуют доработки
          </h3>
          <div className="mt-2 space-y-3">
            {activity.content.incompleteDrafts.map((draft) => (
              <Link
                key={draft.id}
                href={paths.admin.masterclass(draft.id)}
                className="block rounded-xl border border-studio-line bg-white/35 p-3 hover:bg-studio-thread-soft/25"
              >
                <div className="font-medium text-studio-ink">{draft.title}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {draft.missing.map((item) => (
                    <Badge
                      key={item}
                      variant="outline"
                      className="border-studio-line"
                    >
                      {item}
                    </Badge>
                  ))}
                </div>
              </Link>
            ))}
            {activity.content.incompleteDrafts.length === 0 ? (
              <EmptyLine text="Неполных черновиков нет." />
            ) : null}
          </div>
        </div>
      </div>
    </DashboardPanel>
  );
}

function AudienceSection({ activity }: { activity: Activity }) {
  return (
    <DashboardPanel
      title="Пользователи"
      description="Регистрации и первичные источники трафика."
      actionHref={paths.admin.users}
      actionLabel="Все пользователи"
    >
      <div className="flex h-full flex-col gap-6 p-5">
        <MiniBars
          title="Регистрации за 14 дней"
          data={activity.users.registrationsDaily}
          barClassName="bg-studio-thread"
        />

        <div>
          <h3 className="text-sm font-medium text-studio-ink">Источники</h3>
          <div className="mt-2 divide-y divide-studio-line">
            {activity.access.topSources.map((source) => (
              <div
                key={source.source}
                className="flex items-center justify-between py-2.5"
              >
                <span className="text-sm text-studio-ink">
                  {source.source === "direct" ? "Прямой заход" : source.source}
                </span>
                <span className="text-sm text-muted-foreground">
                  {formatNumber(source.total)}
                </span>
              </div>
            ))}
            {activity.access.topSources.length === 0 ? (
              <EmptyLine text="Данных атрибуции пока нет." />
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-studio-ink">
            Последние регистрации
          </h3>
          <div className="mt-2 divide-y divide-studio-line">
            {activity.users.recent.map((item) => (
              <Link
                key={item.id}
                href={paths.admin.user(item.id)}
                className="block py-2.5 hover:bg-studio-thread-soft/25"
              >
                <div className="truncate text-sm font-medium text-studio-ink">
                  {item.name}
                </div>
                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                  {item.email} · {formatDateTime(item.createdAt)}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </DashboardPanel>
  );
}

function AccessSection({
  activity,
  overview,
}: {
  activity: Activity;
  overview: Overview;
}) {
  return (
    <DashboardPanel
      title="Доступы и продажи"
      description="Коды активации и последние покупки Boosty."
    >
      <div className="flex h-full flex-col gap-6 p-5">
        <div className="grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-studio-line text-center">
          <div className="bg-white/35 p-3">
            <div className="font-display text-2xl text-studio-ink">
              {formatNumber(overview.activationCodes.total)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">выдано</div>
          </div>
          <div className="bg-white/35 p-3">
            <div className="font-display text-2xl text-studio-ink">
              {formatNumber(overview.activationCodes.sent)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">отправлено</div>
          </div>
          <div className="bg-white/35 p-3">
            <div className="font-display text-2xl text-studio-ink">
              {formatNumber(overview.activationCodes.redeemed)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              активировано
            </div>
          </div>
        </div>

        <MiniBars
          title="Активации за 14 дней"
          data={activity.access.redemptionsDaily}
          barClassName="bg-studio-gold"
        />

        <div>
          <h3 className="text-sm font-medium text-studio-ink">
            Последние коды
          </h3>
          <div className="mt-2 divide-y divide-studio-line">
            {activity.access.recentActivationCodes.map((code) => (
              <Link
                key={code.id}
                href={paths.admin.masterclass(code.masterclassId)}
                className="block py-2.5 hover:bg-studio-thread-soft/25"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-studio-ink">
                    {code.email}
                  </span>
                  <Badge
                    variant={
                      code.redeemedAt
                        ? "default"
                        : code.sentAt
                          ? "secondary"
                          : "destructive"
                    }
                  >
                    {code.redeemedAt
                      ? "активирован"
                      : code.sentAt
                        ? "отправлен"
                        : "не отправлен"}
                  </Badge>
                </div>
                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                  {code.masterclassTitle}
                </div>
              </Link>
            ))}
            {activity.access.recentActivationCodes.length === 0 ? (
              <EmptyLine text="Кодов активации пока нет." />
            ) : null}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-studio-ink">
            Последние продажи
          </h3>
          <div className="mt-2 divide-y divide-studio-line">
            {activity.sales.recent.map((sale) => (
              <div key={sale.id} className="py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-studio-ink">
                    {sale.buyerName || sale.buyerEmail}
                  </span>
                  <span className="text-sm text-studio-ink">
                    {formatRub(Number(sale.amountRub))}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                  {sale.masterclassTitle ?? "Мастер-класс не определён"} ·{" "}
                  {formatDateTime(sale.soldAt)}
                </div>
              </div>
            ))}
            {activity.sales.recent.length === 0 ? (
              <EmptyLine text="Продаж пока нет." />
            ) : null}
          </div>
        </div>
      </div>
    </DashboardPanel>
  );
}

function DashboardPanel({
  title,
  description,
  actionHref,
  actionLabel,
  children,
}: {
  title: string;
  description: string;
  actionHref?: Route;
  actionLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[1.5rem] border border-studio-line bg-studio-cotton shadow-[0_16px_50px_rgba(23,35,31,0.05)]">
      <div className="border-b border-studio-line px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-studio-ink">{title}</h2>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              {description}
            </p>
          </div>
          {actionHref && actionLabel ? (
            <Link
              href={actionHref}
              className="shrink-0 text-sm font-medium text-studio-thread hover:underline"
            >
              {actionLabel}
            </Link>
          ) : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function MiniBars({
  title,
  data,
  barClassName,
}: {
  title: string;
  data: Array<{ date: string; count: number }>;
  barClassName: string;
}) {
  const total = data.reduce((sum, day) => sum + day.count, 0);
  const max = Math.max(1, ...data.map((day) => day.count));

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-medium text-studio-ink">{title}</h3>
        <span className="font-display text-2xl text-studio-ink">{total}</span>
      </div>
      <div className="mt-3 flex h-20 items-end gap-[3px]" aria-hidden>
        {data.map((day) => (
          <div
            key={day.date}
            title={`${day.date}: ${day.count}`}
            className={cn("min-w-1 flex-1 rounded-t-[3px]", barClassName)}
            style={{
              height:
                day.count === 0
                  ? "2px"
                  : `${Math.max(10, (day.count / max) * 100)}%`,
            }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
        <span>{data[0]?.date.slice(5)}</span>
        <span>{data.at(-1)?.date.slice(5)}</span>
      </div>
    </div>
  );
}

function EmptyLine({ text }: { text: string }) {
  return <p className="py-3 text-sm text-muted-foreground">{text}</p>;
}

function attentionHref(item: AttentionItem): Route {
  if (item.masterclassId && item.lessonId) {
    return `${paths.admin.masterclass(item.masterclassId)}#lesson-${item.lessonId}` as Route;
  }
  if (item.masterclassId) {
    return paths.admin.masterclass(item.masterclassId) as Route;
  }
  return paths.admin.masterclasses;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("ru-RU").format(value);
}

function formatRub(value: number) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatLessons(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} урок`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} урока`;
  }
  return `${count} уроков`;
}
