/**
 * Central Saleor URLs from env. Set `VITE_SALEOR_API_ORIGIN` in `.env` / `.env.local` (see `.env.example`).
 *
 * - Dev (default): browser calls `/api/graphql/` → Vite proxies to same origin value in `vite.config.ts`.
 * - Optional `VITE_API_BASE_URL`: full GraphQL URL override (any mode); direct URL in dev may cause CORS issues.
 */

const trim = (v: string | undefined) => (v ?? "").trim();

export const VITE_API_BASE_URL = trim(import.meta.env.VITE_API_BASE_URL as string | undefined);

/** Saleor API host only, e.g. `http://10.9.1.32` or `https://api.example.com` (no `/api/graphql` path). */
export const VITE_SALEOR_API_ORIGIN = trim(import.meta.env.VITE_SALEOR_API_ORIGIN as string | undefined).replace(
  /\/+$/,
  "",
);

function withTrailingSlash(url: string): string {
  return url.endsWith("/") ? url : `${url}/`;
}

/** If override already ends with `/graphql` (Saleor style), normalize trailing slash only. */
function graphqlUrlFromOverride(override: string): string {
  const base = override.replace(/\/+$/, "");
  if (/\/graphql$/i.test(base)) {
    return withTrailingSlash(base);
  }
  return withTrailingSlash(`${base}/api/graphql`);
}

/** Axios `baseURL` — GraphQL HTTP endpoint. */
export const GRAPHQL_HTTP_URL: string = (() => {
  if (VITE_API_BASE_URL) {
    return graphqlUrlFromOverride(VITE_API_BASE_URL);
  }
  if (import.meta.env.DEV) {
    return "/api/graphql/";
  }
  if (VITE_SALEOR_API_ORIGIN) {
    return withTrailingSlash(`${VITE_SALEOR_API_ORIGIN}/api/graphql`);
  }
  return "http://localhost:8000/api/graphql/";
})();
