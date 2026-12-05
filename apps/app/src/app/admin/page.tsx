import { paths } from "@thestariva/config";
import { redirect } from "next/navigation";

export default function AdminPage() {
  redirect(paths.admin.users);
}
