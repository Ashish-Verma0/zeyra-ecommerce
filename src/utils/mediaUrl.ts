/**
 * Saleor sometimes returns media paths relative to the API host, or protocol-relative URLs.
 * - Dev: relative `/media/...` stays same-origin so Vite can proxy (see vite.config).
 * - Prod: `VITE_SALEOR_API_ORIGIN` prefixes relative paths unless `VITE_SALEOR_MEDIA_ORIGIN` / `VITE_API_BASE_URL` set.
 */
export function resolveMediaUrl(url: string | null | undefined): string {
  const raw = (url ?? "").trim();
  if (!raw) return "";

  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw;
  }

  if (raw.startsWith("//")) {
    if (typeof window !== "undefined") {
      return `${window.location.protocol}${raw}`;
    }
    return `https:${raw}`;
  }

  const mediaOrigin = (import.meta.env.VITE_SALEOR_MEDIA_ORIGIN as string | undefined)?.replace(/\/$/, "");
  if (mediaOrigin) {
    return raw.startsWith("/") ? `${mediaOrigin}${raw}` : `${mediaOrigin}/${raw}`;
  }

  const apiBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (apiBase && /^https?:\/\//i.test(apiBase)) {
    try {
      const origin = new URL(apiBase).origin;
      return raw.startsWith("/") ? `${origin}${raw}` : `${origin}/${raw}`;
    } catch {
      /* ignore */
    }
  }

  const useDirectMedia =
    String(import.meta.env.VITE_GRAPHQL_SAME_ORIGIN ?? "").trim().toLowerCase() === "false";
  const saleorOrigin = (import.meta.env.VITE_SALEOR_MEDIA_ORIGIN as string | undefined)?.replace(/\/$/, "")
    || (import.meta.env.VITE_SALEOR_API_ORIGIN as string | undefined)?.replace(/\/$/, "");
  if (useDirectMedia && saleorOrigin) {
    return raw.startsWith("/") ? `${saleorOrigin}${raw}` : `${saleorOrigin}/${raw}`;
  }

  return raw.startsWith("/") ? raw : `/${raw}`;
}
