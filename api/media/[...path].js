import { proxyMediaNode } from "../../server/saleorProxy.mjs";

/** Vercel: /api/media/:path* → Saleor /media/:path* */
export default async function handler(req, res) {
  const segments = req.query.path;
  const pathPart = Array.isArray(segments) ? segments.join("/") : String(segments ?? "");
  await proxyMediaNode(req, res, `/media/${pathPart}`);
}
