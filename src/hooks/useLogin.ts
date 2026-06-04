import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS } from "@/api/apiRoutes";
import { tokenService } from "@/utils/tokenService";
import { refreshShopDataAfterLogin } from "@/utils/refreshShopData";
import {
  queuePendingAccessLog,
  recordSecuritySessionAfterLogin,
} from "@/utils/securityMetadata";

interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

interface LoginResponse {
  token: string;
  refreshToken: string;
  errors: Array<{ field: string; message: string; code?: string | null }>;
}

type TokenCreateErrorShape = { field?: string | null; message: string; code?: string | null };

/** Thrown when `tokenCreate` fails; `code` mirrors Saleor’s GraphQL error code when present. */
export class LoginMutationError extends Error {
  readonly code: string | null;

  constructor(message: string, code: string | null = null) {
    super(message);
    this.name = "LoginMutationError";
    this.code = code;
    Object.setPrototypeOf(this, LoginMutationError.prototype);
  }
}

const ACCOUNT_NOT_CONFIRMED_MESSAGE =
"Check your inbox to confirm your email, then sign in."

function throwFromTokenCreateErrors(errors: TokenCreateErrorShape[] | undefined): never {
  const first = errors?.[0];
  if (!first) {
    throw new LoginMutationError("Login failed", null);
  }
  const code = first.code ?? null;
  if (code === "ACCOUNT_NOT_CONFIRMED") {
    throw new LoginMutationError(ACCOUNT_NOT_CONFIRMED_MESSAGE, code);
  }
  throw new LoginMutationError(first.message || "Login failed", code);
}

export type UseLoginOptions = {
  /** When true, do not navigate after login (e.g. header modal). */
  skipNavigation?: boolean;
  /** Path to navigate to after login when `skipNavigation` is false. Defaults to `/`. */
  redirectTo?: string;
};

export const useLogin = (options?: UseLoginOptions) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (credentials: LoginCredentials): Promise<LoginResponse> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.TOKEN_CREATE,
        variables: {
          email: credentials.email,
          password: credentials.password,
        },
      });

      if (response.data?.errors) {
        throw new LoginMutationError(response.data.errors[0]?.message || "Login failed", null);
      }

      const data = response.data?.data?.tokenCreate;

      if (data?.errors && data.errors.length > 0) {
        throwFromTokenCreateErrors(data.errors);
      }

      if (!data?.token || !data?.refreshToken) {
        throw new LoginMutationError("Invalid response from server", null);
      }

      return {
        token: data.token,
        refreshToken: data.refreshToken,
        errors: data.errors || [],
      };
    },
    onSuccess: async (data, variables) => {
      tokenService.setTokens(data.token, data.refreshToken, variables.rememberMe || false);
      await refreshShopDataAfterLogin(queryClient);
      try {
        await recordSecuritySessionAfterLogin(variables.email);
      } catch (err) {
        console.warn("Security session sync failed:", err);
      }
      if (!options?.skipNavigation) {
        const target = options?.redirectTo ?? "/";
        navigate(target);
      }
    },
    onError: (error: unknown, variables) => {
      queuePendingAccessLog(variables.email, "unsuccessful", "login");
      const msg =
        error instanceof LoginMutationError
          ? `${error.message} (${error.code ?? "no code"})`
          : error instanceof Error
            ? error.message
            : String(error);
      console.error("Login error:", msg);
    },
  });
};

