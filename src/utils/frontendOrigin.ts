/** Storefront origin for Saleor redirect links — works on localhost and production. */
export function getStorefrontOrigin(): string {
  const fromEnv = import.meta.env.VITE_STOREFRONT_URL as string | undefined;
  if (fromEnv?.trim()) {
    return fromEnv.trim().replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    return window.location.origin.replace(/\/$/, "");
  }
  return "";
}
