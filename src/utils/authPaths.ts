/** Safe in-app path for post-login redirect (no open redirect). */
export function isSafeRelativePath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("://");
}

export function normalizeReturnUrl(path: string | null | undefined, fallback = "/"): string {
  if (path && isSafeRelativePath(path)) return path;
  return fallback;
}
