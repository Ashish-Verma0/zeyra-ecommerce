/**
 * Universal production server: static `dist/` + Saleor GraphQL/media proxy + signup OTP.
 * Works on Railway, Render, Fly.io, VPS, Docker, PM2, Azure, AWS, etc.
 *
 *   npm run build && npm start
 * Env: PORT, SALEOR_API_ORIGIN (or VITE_SALEOR_API_ORIGIN), RESEND_API_KEY, OTP_EMAIL_FROM
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSignupOtpMiddleware } from "./signupOtpHandler.mjs";
import { proxyGraphqlNode, proxyMediaNode } from "./saleorProxy.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, "..", "dist");
const PORT = Number(process.env.PORT || 3000);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
  fs.createReadStream(filePath).pipe(res);
}

function serveSpa(req, res, urlPath) {
  const safe = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
  const candidate = path.join(DIST, safe);
  const hasExtension = path.extname(safe) !== "";

  if (hasExtension && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    sendFile(res, candidate);
    return;
  }

  const index = path.join(DIST, "index.html");
  if (fs.existsSync(index)) {
    sendFile(res, index);
    return;
  }

  res.statusCode = 404;
  res.end("Build not found. Run: npm run build");
}

const otpMiddleware = createSignupOtpMiddleware(process.env);

const server = http.createServer((req, res) => {
  const urlPath = (req.url ?? "/").split("?")[0] || "/";

  if (urlPath.startsWith("/api/signup-otp/")) {
    otpMiddleware(req, res, () => {
      res.statusCode = 404;
      res.end(JSON.stringify({ ok: false, message: "Not found" }));
    });
    return;
  }

  if (urlPath === "/api/graphql" || urlPath === "/api/graphql/") {
    void proxyGraphqlNode(req, res);
    return;
  }

  if (urlPath.startsWith("/media/")) {
    void proxyMediaNode(req, res, urlPath);
    return;
  }

  serveSpa(req, res, urlPath === "/" ? "/index.html" : urlPath);
});

if (!fs.existsSync(DIST)) {
  console.warn(`[production] Warning: ${DIST} missing — run npm run build first`);
}

server.listen(PORT, () => {
  const origin = process.env.SALEOR_API_ORIGIN || process.env.VITE_SALEOR_API_ORIGIN || "(not set)";
  console.log(`[production] http://0.0.0.0:${PORT}`);
  console.log(`[production] static: ${DIST}`);
  console.log(`[production] Saleor proxy → ${origin}`);
});
