"use client";

import { paths } from "@acme/config";
import { useTranslations } from "next-intl";
import { usePathname } from "~/i18n/navigation";

const adminNavigationLabels: Record<string, string> = {
  platform: "Платформа",
  dashboard: "Дашборд",
  overview: "Обзор",
  analytics: "Аналитика",
  reports: "Отчёты",
  lifecycle: "Жизненный цикл",
  active: "Активные",
  archive: "Архив",
  trends: "Тренды",
  projects: "Проекты",
  activeProjects: "Активные проекты",
  team: "Команда",
  members: "Участники",
  roles: "Роли",
  settings: "Настройки",
  documents: "Документы",
  dataLibrary: "Библиотека данных",
  wordAssistant: "Помощник Word",
  more: "Ещё",
  open: "Открыть",
  share: "Поделиться",
  delete: "Удалить",
  account: "Аккаунт",
  billing: "Оплата",
  notifications: "Уведомления",
  logout: "Выйти",
};

export type NavigationTranslations = ReturnType<typeof useTranslations>;

export function isAdminPathname(pathname: string) {
  return (
    pathname === paths.admin.root || pathname.startsWith(`${paths.admin.root}/`)
  );
}

export function useNavigationTranslations() {
  const t = useTranslations("Navigation");
  const pathname = usePathname();

  if (!isAdminPathname(pathname)) return t;

  return ((key: string) => adminNavigationLabels[key] ?? key) as typeof t;
}
