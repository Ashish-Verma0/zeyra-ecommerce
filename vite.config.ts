import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { signupOtpPlugin } from "./vite-plugin-signup-otp";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  /** Must match `VITE_SALEOR_API_ORIGIN` in `.env` — dev browser uses `/api/graphql`, Vite forwards here. */
  const graphqlProxyTarget =
    env.VITE_GRAPHQL_PROXY_TARGET || env.VITE_SALEOR_API_ORIGIN || "http://localhost:8000";

  return {
    server: {
      host: "::",
      port: 8080,
      proxy: {
        "/api/graphql": {
          target: graphqlProxyTarget,
          changeOrigin: true,
          secure: false,
        },
        "/media": {
          target: graphqlProxyTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    plugins: [react(), signupOtpPlugin(env)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
