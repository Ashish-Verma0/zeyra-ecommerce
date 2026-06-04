/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `true` → `useCategoryProducts` logs each Saleor pagination step (dev only). */
  readonly VITE_DEBUG_CATEGORY_PRODUCTS?: string;
  /** Saleor host only, e.g. `http://10.9.1.32` — GraphQL + proxy + prod media fallbacks (`src/config/saleorEnv.ts`). */
  readonly VITE_SALEOR_API_ORIGIN?: string;
  /** Full GraphQL URL override (any mode). Dev: direct URL may need CORS on Saleor. */
  readonly VITE_API_BASE_URL?: string;
  /** Set to `false` to call Saleor directly in prod (CORS + HTTPS required). Default: same-origin `/api/graphql/`. */
  readonly VITE_GRAPHQL_SAME_ORIGIN?: string;
  /** Optional Vite proxy target; defaults to `VITE_SALEOR_API_ORIGIN` then localhost:8000. */
  readonly VITE_GRAPHQL_PROXY_TARGET?: string;
  readonly VITE_SALEOR_MEDIA_ORIGIN?: string;
  readonly VITE_SALEOR_CHANNEL?: string;
  /** Saleor payment gateway id when user picks a saved card (must match channel gateway). */
  readonly VITE_PAYMENT_GATEWAY_ID?: string;
  /** Set `true` to allow mirumee.payments.dummy / Dummy Payment App in production builds (not recommended). */
  readonly VITE_ALLOW_TEST_PAYMENTS?: string;
  readonly VITE_SALEOR_APP_TOKEN?: string;
  readonly VITE_ACCOUNT_CONFIRM_REDIRECT_URL?: string;
  readonly VITE_PASSWORD_RESET_REDIRECT_URL?: string;
  /** Public storefront URL for Saleor emails (production). Defaults to `window.location.origin`. */
  readonly VITE_STOREFRONT_URL?: string;
  /** Production OTP API base, e.g. `https://shop.example.com/api/signup-otp`. Dev uses Vite middleware. */
  readonly VITE_SIGNUP_OTP_API_URL?: string;
}
