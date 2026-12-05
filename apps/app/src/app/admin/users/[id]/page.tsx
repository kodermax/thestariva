import { hasAdminRole, isAdmin } from "@thestariva/auth/roles";
import { paths } from "@thestariva/config";
import {
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@thestariva/ui";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { AdminSiteHeader } from "~/components/admin/admin-site-header";
import { AdminUserActions } from "~/components/admin/user-actions";
import {
  formatDateTime,
  hostnameOf,
  locationLabel,
  safeHttpUrl,
  sourceLabel,
  valueOrDash,
} from "~/lib/user-insights";
import { api } from "~/orpc/server";

export const metadata: Metadata = {
  title: "Пользователь",
  robots: { index: false, follow: false },
};

export const instant = false;

type Params = Promise<{ id: string }>;

function roleLabel(role: string | null | undefined) {
  if (!role) return "—";
  const labels: Record<string, string> = {
    admin: "администратор",
    user: "пользователь",
  };
  return role
    .split(",")
    .map((part) => {
      const normalized = part.trim();
      return labels[normalized] ?? normalized;
    })
    .join(", ");
}

function languageLabel(language: string | null | undefined) {
  if (!language) return "—";
  const labels: Record<string, string> = {
    en: "английский",
    fr: "французский",
    es: "испанский",
    ru: "русский",
  };
  return labels[language] ?? language;
}

function authMethodLabel(method: string | null | undefined) {
  if (!method) return "—";
  const labels: Record<string, string> = {
    email: "email + пароль",
    "email-otp": "email-код",
    google: "Google",
    "magic-link": "magic link",
    passkey: "passkey",
    "admin-impersonation": "impersonation админом",
  };
  return labels[method] ?? method;
}

export default function AdminUserDetailPage({ params }: { params: Params }) {
  return (
    <>
      <AdminSiteHeader title="Карточка пользователя" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:px-6">
        <Suspense fallback={<Skeleton className="h-[42rem] w-full" />}>
          <UserDetail params={params} />
        </Suspense>
      </div>
    </>
  );
}

async function UserDetail({ params }: { params: Params }) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session.user)) {
    return redirect(paths.dashboard.root as Route);
  }

  const { id } = await params;
  const data = await api.admin.users.byId({ id }).catch((error: unknown) => {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "NOT_FOUND"
    ) {
      notFound();
    }
    throw error;
  });
  const { user, attribution, sessions, authEvents, accounts, stats } = data;
  const latestSession = sessions[0];
  const device = {
    browser: latestSession?.browser ?? data.attributionDevice.browser,
    os: latestSession?.os ?? data.attributionDevice.os,
    deviceType: latestSession?.deviceType ?? data.attributionDevice.deviceType,
  };

  const profileFields: DetailField[] = [
    ["ID", user.id, true],
    ["Имя пользователя", valueOrDash(user.username)],
    ["Электронная почта подтверждена", user.emailVerified ? "да" : "нет"],
    ["Язык", languageLabel(user.language)],
    ["Роль", roleLabel(user.role)],
    [
      "Блокировка",
      user.banned ? `да${user.banReason ? ` — ${user.banReason}` : ""}` : "нет",
    ],
    ["Создан", formatDateTime(user.createdAt)],
    ["Обновлён", formatDateTime(user.updatedAt)],
    ["Всего сессий", stats.sessions],
    ["Способов входа", stats.accounts],
  ];
  const acquisitionFields: DetailField[] = [
    ["Источник", sourceLabel(attribution)],
    ["UTM-источник", valueOrDash(attribution?.utmSource)],
    ["UTM-канал", valueOrDash(attribution?.utmMedium)],
    ["UTM-кампания", valueOrDash(attribution?.utmCampaign)],
    ["UTM-ключевое слово", valueOrDash(attribution?.utmTerm)],
    ["UTM-содержание", valueOrDash(attribution?.utmContent)],
    ["gclid", valueOrDash(attribution?.gclid), true],
    ["yclid", valueOrDash(attribution?.yclid), true],
    ["fbclid", valueOrDash(attribution?.fbclid), true],
    ["msclkid", valueOrDash(attribution?.msclkid), true],
    ["ttclid", valueOrDash(attribution?.ttclid), true],
    [
      "Домен источника перехода",
      valueOrDash(hostnameOf(attribution?.firstReferrer)),
    ],
  ];
  const networkFields: DetailField[] = [
    ["Первый IP", valueOrDash(attribution?.firstIpAddress), true],
    ["Последний IP", valueOrDash(attribution?.lastIpAddress), true],
    [
      "Первый город",
      locationLabel({
        city: attribution?.firstCity,
        region: attribution?.firstRegion,
        country: attribution?.firstCountry,
      }),
    ],
    [
      "Последний город",
      locationLabel({
        city: attribution?.lastCity,
        region: attribution?.lastRegion,
        country: attribution?.lastCountry,
      }),
    ],
    ["IP текущей сессии", valueOrDash(latestSession?.ipAddress), true],
    [
      "Город текущей сессии",
      locationLabel({
        city: latestSession?.city,
        region: latestSession?.region,
        country: latestSession?.country,
      }),
    ],
    ["Часовой пояс edge-запроса", valueOrDash(latestSession?.timezone)],
    ["Часовой пояс браузера", valueOrDash(attribution?.clientTimezone)],
    ["Язык edge-запроса", valueOrDash(latestSession?.locale)],
    ["Язык браузера", valueOrDash(attribution?.clientLocale)],
    ["Первый визит", formatDateTime(attribution?.firstSeenAt)],
    ["Последняя активность", formatDateTime(attribution?.lastSeenAt)],
  ];
  const deviceFields: DetailField[] = [
    ["Браузер", valueOrDash(device.browser)],
    ["ОС", valueOrDash(device.os)],
    ["Тип устройства", valueOrDash(device.deviceType)],
    [
      "Экран",
      attribution?.screenWidth && attribution.screenHeight
        ? `${attribution.screenWidth}×${attribution.screenHeight}`
        : "—",
    ],
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Button
            variant="ghost"
            size="sm"
            render={<Link href={paths.admin.users} />}
          >
            ← Все пользователи
          </Button>
          <h1 className="mt-2 text-xl font-semibold">{user.name}</h1>
          <p className="text-muted-foreground text-sm">{user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          {hasAdminRole(user.role) && <Badge>админ</Badge>}
          {user.banned ? (
            <Badge variant="destructive">заблокирован</Badge>
          ) : (
            <Badge variant="secondary">активен</Badge>
          )}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Профиль и доступ</CardTitle>
            <CardDescription>
              Аккаунт, роли, блокировка и связанные способы входа.
            </CardDescription>
            <CardAction>
              <AdminUserActions
                id={user.id}
                isAdmin={hasAdminRole(user.role)}
                banned={Boolean(user.banned)}
                isSelf={user.id === session.user.id}
                redirectAfterDelete
              />
            </CardAction>
          </CardHeader>
          <CardContent>
            <DetailFields fields={profileFields} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Реклама и первый источник</CardTitle>
            <CardDescription>
              Первичная атрибуция: откуда пользователь изначально пришёл.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DetailFields fields={acquisitionFields} />
            <div className="mt-4 space-y-3 text-sm">
              <UrlField
                label="Первая посадочная страница"
                value={attribution?.firstLandingPage}
              />
              <UrlField
                label="Источник перехода"
                value={attribution?.firstReferrer}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Сеть и география</CardTitle>
            <CardDescription>
              IP и геолокация первого визита и последней активности.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DetailFields fields={networkFields} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Устройство и браузер</CardTitle>
            <CardDescription>
              Технические данные последней активности пользователя.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DetailFields fields={deviceFields} />
            <div className="mt-4 space-y-3">
              <UserAgentField
                label="User-Agent первого визита"
                value={attribution?.firstUserAgent}
              />
              <UserAgentField
                label="User-Agent последней активности"
                value={attribution?.lastUserAgent}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Авторизации</CardTitle>
          <CardDescription>
            Последние 50 авторизаций. История сохраняется после выхода, отзыва
            или истечения сессии.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Когда</TableHead>
                <TableHead>Способ</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Город</TableHead>
                <TableHead>Устройство</TableHead>
                <TableHead>User-Agent</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {authEvents.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{formatDateTime(item.createdAt)}</TableCell>
                  <TableCell>{authMethodLabel(item.method)}</TableCell>
                  <TableCell>{valueOrDash(item.ipAddress)}</TableCell>
                  <TableCell className="max-w-44 whitespace-normal">
                    {locationLabel({
                      city: item.city,
                      region: item.region,
                      country: item.country,
                    })}
                  </TableCell>
                  <TableCell className="max-w-44 whitespace-normal">
                    {[item.browser, item.os, item.deviceType]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </TableCell>
                  <TableCell
                    className="max-w-80 truncate"
                    title={item.userAgent ?? undefined}
                  >
                    {valueOrDash(item.userAgent)}
                  </TableCell>
                </TableRow>
              ))}
              {authEvents.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-muted-foreground h-20 text-center"
                  >
                    Авторизаций пока нет.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Сессии</CardTitle>
          <CardDescription>
            Последние 20 активных или ещё хранящихся сессий. Токены сессий не
            показываются в API и интерфейсе.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Создана</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Город</TableHead>
                <TableHead>Устройство</TableHead>
                <TableHead>Язык</TableHead>
                <TableHead>Истекает</TableHead>
                <TableHead>User-Agent</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{formatDateTime(item.createdAt)}</TableCell>
                  <TableCell>{valueOrDash(item.ipAddress)}</TableCell>
                  <TableCell className="max-w-44 whitespace-normal">
                    {locationLabel({
                      city: item.city,
                      region: item.region,
                      country: item.country,
                    })}
                  </TableCell>
                  <TableCell className="max-w-44 whitespace-normal">
                    {[item.browser, item.os, item.deviceType]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </TableCell>
                  <TableCell>{valueOrDash(item.locale)}</TableCell>
                  <TableCell>{formatDateTime(item.expiresAt)}</TableCell>
                  <TableCell
                    className="max-w-80 truncate"
                    title={item.userAgent ?? undefined}
                  >
                    {valueOrDash(item.userAgent)}
                  </TableCell>
                </TableRow>
              ))}
              {sessions.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="text-muted-foreground h-20 text-center"
                  >
                    Сессий пока нет.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Способы входа</CardTitle>
          <CardDescription>
            Связанные способы входа; токены доступа, токены обновления и пароли
            не показываются.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Провайдер</TableHead>
                <TableHead>ID аккаунта</TableHead>
                <TableHead>Область доступа</TableHead>
                <TableHead>Создан</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.providerId}</TableCell>
                  <TableCell className="max-w-72 truncate">
                    {item.accountId}
                  </TableCell>
                  <TableCell>{valueOrDash(item.scope)}</TableCell>
                  <TableCell>{formatDateTime(item.createdAt)}</TableCell>
                </TableRow>
              ))}
              {accounts.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-muted-foreground h-20 text-center"
                  >
                    Связанных способов входа нет.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

type DetailField = [label: string, value: ReactNode, mono?: boolean];

function DetailFields({ fields }: { fields: DetailField[] }) {
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      {fields.map(([label, value, mono]) => (
        <div key={label} className="min-w-0">
          <dt className="text-muted-foreground text-xs">{label}</dt>
          <dd className={mono ? "break-all font-mono text-xs" : "break-words"}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function UrlField({ label, value }: { label: string; value?: string | null }) {
  const safe = safeHttpUrl(value);
  return (
    <div className="min-w-0">
      <div className="text-muted-foreground text-xs">{label}</div>
      {value && safe ? (
        <a
          href={safe}
          target="_blank"
          rel="noreferrer"
          className="break-all text-primary text-sm hover:underline"
        >
          {value}
        </a>
      ) : (
        <div className="break-all text-sm">{value ?? "—"}</div>
      )}
    </div>
  );
}

function UserAgentField({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="min-w-0">
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className="break-all rounded-md bg-muted p-2 font-mono text-xs">
        {value ?? "—"}
      </div>
    </div>
  );
}
