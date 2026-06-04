/**
 * Central Saleor URLs — works on every deploy target (Vercel, Netlify, Cloudflare, Docker, `npm start`, etc.).
 *
 * Browser always uses same-origin `/api/graphql/` (no CORS). Platform proxies forward to `SALEOR_API_ORIGIN`.
 * Set `VITE_SALEOR_API_ORIGIN` at build time for media URLs + optional direct-API fallback.
 * Override with `VITE_API_BASE_URL` only if you intentionally call Saleor directly from the browser.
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

const graphqlSameOriginDisabled =
  String(import.meta.env.VITE_GRAPHQL_SAME_ORIGIN ?? "").trim().toLowerCase() === "false";

/** Axios `baseURL` — GraphQL HTTP endpoint (same-origin proxy by default). */
export const GRAPHQL_HTTP_URL: string = (() => {
  if (VITE_API_BASE_URL) {
    return graphqlUrlFromOverride(VITE_API_BASE_URL);
  }
  if (!graphqlSameOriginDisabled) {
    return "/api/graphql/";
  }
  if (VITE_SALEOR_API_ORIGIN) {
    return withTrailingSlash(`${VITE_SALEOR_API_ORIGIN}/api/graphql`);
  }
  return "http://localhost:8000/api/graphql/";
})();

/** Used when host has no API proxy (static-only); requires CORS on Saleor. */
export const GRAPHQL_DIRECT_FALLBACK_URL: string | undefined = VITE_SALEOR_API_ORIGIN
  ? withTrailingSlash(`${VITE_SALEOR_API_ORIGIN}/api/graphql`)
  : undefined;
