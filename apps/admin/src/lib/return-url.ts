import { paths } from "@thestariva/config";

export function safeReturnPath(value: string | null | undefined) {
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return paths.dashboard.root;
  }
  return value;
}
