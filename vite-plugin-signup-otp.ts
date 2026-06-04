import type { Plugin } from "vite";
import { createSignupOtpMiddleware } from "./server/signupOtpHandler.mjs";

type Env = Record<string, string>;

/** Dev + preview: OTP API on same origin via `/api/signup-otp/*`. */
export function signupOtpPlugin(env: Env): Plugin {
  const middleware = createSignupOtpMiddleware({
    RESEND_API_KEY: env.RESEND_API_KEY ?? process.env.RESEND_API_KEY,
    OTP_EMAIL_FROM: env.OTP_EMAIL_FROM ?? process.env.OTP_EMAIL_FROM,
    NODE_ENV: env.MODE === "production" && !env.DEV ? "production" : "development",
  });

  const attach = (server: { middlewares: { use: (fn: typeof middleware) => void } }) => {
    server.middlewares.use(middleware);
  };

  return {
    name: "signup-otp-api",
    configureServer: attach,
    configurePreviewServer: attach,
  };
}
