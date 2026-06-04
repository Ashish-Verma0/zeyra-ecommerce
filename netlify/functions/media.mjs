import { getSaleorOrigin } from "../../server/saleorOrigin.mjs";

export default async (request, context) => {
  const origin = getSaleorOrigin(process.env);
  const splat = context.params?.splat ?? "";
  const url = new URL(request.url);
  const target = `${origin}/media/${splat}${url.search}`;
  const upstream = await fetch(target, { method: request.method });
  const headers = new Headers(upstream.headers);
  return new Response(upstream.body, { status: upstream.status, headers });
};
