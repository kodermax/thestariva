import { hasAdminRole, isAdmin } from "@thestariva/auth/roles";
import { paths } from "@thestariva/config";
import {
  Badge,
  Button,
  Input,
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
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { AdminSiteHeader } from "~/components/admin/admin-site-header";
import { AdminUserActions } from "~/components/admin/user-actions";
import {
  formatDateTime,
  locationLabel,
  sourceLabel,
} from "~/lib/user-insights";
import { api } from "~/orpc/server";

export const metadata: Metadata = {
  title: "Пользователи",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{
  query?: string | string[];
  page?: string | string[];
}>;

const PAGE_SIZE = 20;

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function usersHref(page: number, query?: string): Route {
  const params = new URLSearchParams();
  if (query) params.set("query", query);
  if (page > 1) params.set("page", String(page));
  const suffix = params.toString();
  return (
    suffix ? `${paths.admin.users}?${suffix}` : paths.admin.users
  ) as Route;
}

export default function AdminUsersPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <>
      <AdminSiteHeader title="Пользователи" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:px-6">
        <div>
          <h1 className="text-xl font-semibold">Пользователи</h1>
          <p className="text-muted-foreground text-sm">
            Атрибуция, география, устройства, сессии и модерация аккаунтов.
          </p>
        </div>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <UsersTable searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function UsersTable({ searchParams }: { searchParams: SearchParams }) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session.user)) {
    return redirect(paths.dashboard.root as Route);
  }

  const params = await searchParams;
  const query = firstParam(params.query)?.trim() || undefined;
  const requestedPage = Number(firstParam(params.page) ?? "1");
  const page = Number.isFinite(requestedPage)
    ? Math.max(1, Math.floor(requestedPage))
    : 1;
  const result = await api.admin.users.list({
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
    query,
  });
  const pageCount = Math.max(1, Math.ceil(result.total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <form method="get" className="flex max-w-xl gap-2">
        <Input
          type="search"
          name="query"
          defaultValue={query}
          placeholder="Поиск по имени или электронной почте"
        />
        <Button type="submit" variant="outline">
          Найти
        </Button>
      </form>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Пользователь</TableHead>
              <TableHead>Реклама / источник</TableHead>
              <TableHead>IP</TableHead>
              <TableHead>Город</TableHead>
              <TableHead>Устройство</TableHead>
              <TableHead>Регистрация</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead className="text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.items.map((item) => {
              const attribution = item.attribution;
              const latest = item.latestSession;
              const ip =
                latest?.ipAddress ??
                attribution?.lastIpAddress ??
                attribution?.firstIpAddress;
              const location = locationLabel({
                city: latest?.city ?? attribution?.firstCity,
                region: latest?.region ?? attribution?.firstRegion,
                country: latest?.country ?? attribution?.firstCountry,
              });
              const device = [latest?.browser, latest?.os, latest?.deviceType]
                .filter(Boolean)
                .join(" · ");

              return (
                <TableRow key={item.id}>
                  <TableCell className="max-w-64 whitespace-normal">
                    <Link
                      href={paths.admin.user(item.id)}
                      className="font-medium hover:underline"
                    >
                      {item.name}
                    </Link>
                    <div className="text-muted-foreground text-xs">
                      {item.email}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-48 whitespace-normal">
                    <div className="font-medium">
                      {sourceLabel(attribution)}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {attribution?.utmCampaign ??
                        attribution?.utmMedium ??
                        "—"}
                    </div>
                  </TableCell>
                  <TableCell>{ip ?? "—"}</TableCell>
                  <TableCell className="max-w-48 whitespace-normal">
                    {location}
                  </TableCell>
                  <TableCell className="max-w-44 whitespace-normal">
                    {device || "—"}
                  </TableCell>
                  <TableCell>{formatDateTime(item.createdAt)}</TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      {hasAdminRole(item.role) && <Badge>админ</Badge>}
                      {item.banned ? (
                        <Badge variant="destructive">заблокирован</Badge>
                      ) : (
                        <Badge variant="secondary">активен</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <AdminUserActions
                      id={item.id}
                      isAdmin={hasAdminRole(item.role)}
                      banned={Boolean(item.banned)}
                      isSelf={item.id === session.user.id}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
            {result.items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-muted-foreground h-24 text-center"
                >
                  Пользователи не найдены.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="text-muted-foreground text-sm">
          Всего: {result.total} · страница {page} из {pageCount}
        </div>
        <div className="flex gap-2">
          {page > 1 && (
            <Button
              variant="outline"
              render={<Link href={usersHref(page - 1, query)} />}
            >
              Назад
            </Button>
          )}
          {page < pageCount && (
            <Button
              variant="outline"
              render={<Link href={usersHref(page + 1, query)} />}
            >
              Вперёд
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
