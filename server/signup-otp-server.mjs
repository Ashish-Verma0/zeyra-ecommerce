/**
 * Standalone OTP API for production (run beside static frontend or behind reverse proxy).
 * Usage: RESEND_API_KEY=... OTP_EMAIL_FROM="Zeyra <noreply@yourdomain.com>" node server/signup-otp-server.mjs
 */
import http from "node:http";
import { createSignupOtpMiddleware } from "./signupOtpHandler.mjs";

const PORT = Number(process.env.OTP_SERVER_PORT || 3099);
const middleware = createSignupOtpMiddleware(process.env);

const server = http.createServer((req, res) => {
  middleware(req, res, () => {
    res.statusCode = 404;
    res.end("Not found");
  });
});

server.listen(PORT, () => {
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  console.log(`[signup-otp] listening on http://127.0.0.1:${PORT}`);
  console.log(`[signup-otp] email: ${hasResend ? "Resend enabled" : "dev codes only (set RESEND_API_KEY)"}`);
});
