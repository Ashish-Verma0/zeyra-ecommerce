import { proxyGraphqlFetch } from "../../server/saleorProxy.mjs";

/** Cloudflare Pages: /api/graphql */
export async function onRequest(context) {
  return proxyGraphqlFetch(context.request, context.env);
}
