import { getSaleorOrigin } from "../../server/saleorOrigin.mjs";

/** Cloudflare Pages: /media/* */
export async function onRequest(context) {
  const origin = getSaleorOrigin(context.env);
  const segments = context.params.path;
  const pathPart = Array.isArray(segments) ? segments.join("/") : String(segments ?? "");
  const url = new URL(context.request.url);
  const target = `${origin}/media/${pathPart}${url.search}`;
  const upstream = await fetch(target, { method: context.request.method });
  return new Response(upstream.body, { status: upstream.status, headers: upstream.headers });
}
