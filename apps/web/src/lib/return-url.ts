// Same rules Better Auth applies to its callback URLs: a browser reads a tab
// as nothing and turns `/<tab>/host` into `//host`, and some routers decode
// `%2f` before matching.
// biome-ignore lint/suspicious/noControlCharactersInRegex: the point is to reject them, same as Better Auth
const CONTROL_CHARACTER = /[\u0000-\u001f\u007f-\u009f]/;
const ENCODED_SEPARATOR = /%2f|%5c/i;

export function safeReturnPath(value: string | null | undefined) {
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    CONTROL_CHARACTER.test(value) ||
    ENCODED_SEPARATOR.test(value.split(/[?#]/, 1)[0] ?? "")
  ) {
    return "/dashboard";
  }
  return value;
}

export function withRedeemFragment(returnPath: string) {
  if (returnPath.includes("#")) return returnPath;
  const url = new URL(returnPath, "https://thestariva.invalid");
  if (url.pathname !== "/dashboard" || url.searchParams.get("redeem") !== "1") {
    return returnPath;
  }
  return `${returnPath}#redeem`;
}
