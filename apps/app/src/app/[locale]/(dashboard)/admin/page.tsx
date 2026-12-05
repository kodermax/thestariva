import { paths } from "@acme/config";
import { locale as rootLocale } from "next/root-params";
import { redirect } from "~/i18n/navigation";

export default async function AdminPage() {
  return redirect({
    href: paths.admin.users,
    locale: await rootLocale(),
  });
}
