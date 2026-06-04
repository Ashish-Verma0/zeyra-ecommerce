/** Saleor API host for all deployment proxies (no trailing slash). */
export function getSaleorOrigin(env = process.env) {
  const raw =
    env.SALEOR_API_ORIGIN ||
    env.VITE_SALEOR_API_ORIGIN ||
    env.VITE_GRAPHQL_PROXY_TARGET ||
    "";
  const origin = String(raw).trim().replace(/\/+$/, "");
  if (!origin) {
    throw new Error(
      "Set SALEOR_API_ORIGIN (or VITE_SALEOR_API_ORIGIN) to your Saleor host, e.g. https://api.yourshop.com",
    );
  }
  return origin;
}
