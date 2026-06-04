import { getSaleorOrigin } from "./saleorOrigin.mjs";

const PROXY_ERROR_HINT =
  "Saleor API unreachable from the host. Use a public HTTPS SALEOR_API_ORIGIN, or deploy with `npm start` on a network that can reach your API.";

function pickForwardHeaders(incoming) {
  const headers = new Headers();
  const contentType = incoming.get?.("content-type") ?? incoming.headers?.["content-type"];
  if (contentType) headers.set("Content-Type", contentType);
  const authorization = incoming.get?.("authorization") ?? incoming.headers?.authorization;
  if (authorization) headers.set("Authorization", authorization);
  return headers;
}

function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "string") return req.body;
    return JSON.stringify(req.body);
  }
  return undefined;
}

/** Fetch API — Cloudflare Pages, edge adapters. */
export async function proxyGraphqlFetch(request, env = process.env) {
  let origin;
  try {
    origin = getSaleorOrigin(env);
  } catch (error) {
    return Response.json(
      { errors: [{ message: error instanceof Error ? error.message : "Saleor origin not configured" }] },
      { status: 500 },
    );
  }

  const target = `${origin}/api/graphql/`;
  const method = request.method || "GET";
  const headers = pickForwardHeaders(request.headers);
  const init = { method, headers };

  if (method !== "GET" && method !== "HEAD") {
    init.body = await request.text();
    if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  }

  try {
    const upstream = await fetch(target, init);
    const text = await upstream.text();
    const responseHeaders = new Headers();
    const upstreamContentType = upstream.headers.get("content-type");
    if (upstreamContentType) responseHeaders.set("Content-Type", upstreamContentType);
    return new Response(text, { status: upstream.status, headers: responseHeaders });
  } catch (error) {
    return Response.json(
      {
        errors: [{ message: PROXY_ERROR_HINT, detail: error instanceof Error ? error.message : String(error) }],
      },
      { status: 502 },
    );
  }
}

/** Node IncomingMessage — Vercel, Netlify, production server. */
export async function proxyGraphqlNode(req, res, env = process.env) {
  let origin;
  try {
    origin = getSaleorOrigin(env);
  } catch (error) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ errors: [{ message: error instanceof Error ? error.message : "Saleor origin not configured" }] }));
    return;
  }

  const target = `${origin}/api/graphql/`;
  const method = req.method || "GET";
  const headers = pickForwardHeaders(req);
  const init = { method, headers };

  if (method !== "GET" && method !== "HEAD") {
    const body = readBody(req);
    if (body !== undefined) {
      init.body = body;
      if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    }
  }

  try {
    const upstream = await fetch(target, init);
    const text = await upstream.text();
    res.statusCode = upstream.status;
    const upstreamContentType = upstream.headers.get("content-type");
    if (upstreamContentType) res.setHeader("Content-Type", upstreamContentType);
    res.end(text);
  } catch (error) {
    res.statusCode = 502;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        errors: [{ message: PROXY_ERROR_HINT, detail: error instanceof Error ? error.message : String(error) }],
      }),
    );
  }
}

export async function proxyMediaNode(req, res, pathname, env = process.env) {
  let origin;
  try {
    origin = getSaleorOrigin(env);
  } catch (error) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Saleor origin not configured" }));
    return;
  }

  const mediaPath = pathname.replace(/^\/media\/?/, "");
  const query = req.url?.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
  const target = `${origin}/media/${mediaPath}${query}`;

  try {
    const upstream = await fetch(target, { method: req.method || "GET" });
    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.statusCode = upstream.status;
    const contentType = upstream.headers.get("content-type");
    if (contentType) res.setHeader("Content-Type", contentType);
    const cacheControl = upstream.headers.get("cache-control");
    if (cacheControl) res.setHeader("Cache-Control", cacheControl);
    res.end(buffer);
  } catch (error) {
    res.statusCode = 502;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        error: "Media proxy failed",
        detail: error instanceof Error ? error.message : String(error),
      }),
    );
  }
}

/** Vercel / Netlify default export. */
export default async function saleorGraphqlHandler(req, res) {
  await proxyGraphqlNode(req, res);
}
