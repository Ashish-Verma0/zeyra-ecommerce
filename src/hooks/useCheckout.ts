import { useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { useAuthSession } from "@/hooks/useAuthSession";
import { persistActiveCheckoutId } from "@/utils/checkoutAccountSync";
import { tokenService } from "@/utils/tokenService";
import { GRAPHQL_MUTATIONS, GRAPHQL_QUERIES, SALEOR_CHANNEL } from "@/api/apiRoutes";
import type { CheckoutNode } from "@/utils/checkoutMapper";
import { CHECKOUT_EXPIRED_MESSAGE, isCheckoutNotFound } from "@/utils/checkoutErrors";

interface CheckoutLineInput {
  quantity: number;
  variantId: string;
}

interface CheckoutLineUpdateInput {
  lineId: string;
  quantity: number;
}

export interface CheckoutCreateInput {
  channel: string;
  email?: string;
  lines?: CheckoutLineInput[];
}

interface CheckoutLinesAddVariables {
  checkoutId: string;
  lines: CheckoutLineInput[];
}

interface CheckoutLinesUpdateVariables {
  checkoutId: string;
  lines: CheckoutLineUpdateInput[];
}

interface CheckoutLineDeleteVariables {
  checkoutId: string;
  lineId: string;
}

export interface CheckoutMutationResult {
  checkout: CheckoutNode | null;
  errors: Array<{
    field: string | null;
    message: string;
    code: string;
  }>;
}

const CHECKOUT_TOKEN_KEY = "checkout_token";
const CHECKOUT_ID_KEY = "checkout_id";
export const CHECKOUT_QUERY_ROOT = "checkout" as const;

const checkoutSessionListeners = new Set<() => void>();

const notifyCheckoutSessionChange = () => {
  checkoutSessionListeners.forEach((listener) => listener());
};

export const subscribeCheckoutSession = (listener: () => void) => {
  checkoutSessionListeners.add(listener);
  return () => {
    checkoutSessionListeners.delete(listener);
  };
};

/** Re-renders when checkout id/token is saved or cleared in localStorage. */
export const useCheckoutSessionId = (): string | null =>
  useSyncExternalStore(subscribeCheckoutSession, getCheckoutId, () => null);

export const getCheckoutToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CHECKOUT_TOKEN_KEY);
};

export const setCheckoutToken = (token: string): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem(CHECKOUT_TOKEN_KEY, token);
  notifyCheckoutSessionChange();
};

export const getCheckoutId = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CHECKOUT_ID_KEY);
};

export const setCheckoutId = (id: string): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem(CHECKOUT_ID_KEY, id);
  notifyCheckoutSessionChange();
};

export const clearCheckout = (): void => {
  if (typeof window === "undefined") return;
  localStorage.removeItem(CHECKOUT_TOKEN_KEY);
  localStorage.removeItem(CHECKOUT_ID_KEY);
  notifyCheckoutSessionChange();
};

const persistCheckout = (checkout: CheckoutNode | null | undefined): void => {
  if (!checkout) return;
  setCheckoutToken(checkout.token);
  setCheckoutId(checkout.id);
};

const parseGraphqlErrors = (response: { data?: { errors?: Array<{ message?: string }> } }): void => {
  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "GraphQL request failed");
  }
};

const parseMutationErrors = (
  errors: CheckoutMutationResult["errors"] | undefined,
  fallback: string,
): void => {
  if (errors?.length) {
    throw new Error(errors[0].message || fallback);
  }
};

export const checkoutQueryKey = (
  checkoutId?: string | null,
  authenticated?: boolean,
) =>
  authenticated === undefined
    ? ([CHECKOUT_QUERY_ROOT, checkoutId ?? getCheckoutId()] as const)
    : ([CHECKOUT_QUERY_ROOT, checkoutId ?? getCheckoutId(), authenticated ? "user" : "guest"] as const);

export const getCheckoutFromCache = (
  queryClient: QueryClient,
  checkoutId: string,
): CheckoutNode | null | undefined =>
  queryClient.getQueryData<CheckoutNode | null>(checkoutQueryKey(checkoutId, true)) ??
  queryClient.getQueryData<CheckoutNode | null>(checkoutQueryKey(checkoutId, false)) ??
  queryClient.getQueryData<CheckoutNode | null>(checkoutQueryKey(checkoutId)) ??
  null;

export const setCheckoutInCache = (
  queryClient: QueryClient,
  checkout: CheckoutNode | null | undefined,
): void => {
  if (!checkout) return;
  persistCheckout(checkout);
  queryClient.setQueryData(checkoutQueryKey(checkout.id, true), checkout);
  queryClient.setQueryData(checkoutQueryKey(checkout.id, false), checkout);
  if (tokenService.isAuthenticated()) {
    void persistActiveCheckoutId(checkout.id).catch(() => {
      /* cross-device metadata is best-effort */
    });
  }
};

const syncCheckoutCache = (queryClient: QueryClient, checkout: CheckoutNode | null | undefined): void => {
  setCheckoutInCache(queryClient, checkout);
};

export const useCheckoutQuery = () => {
  const checkoutId = useCheckoutSessionId();
  const isAuthenticated = useAuthSession();
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: checkoutQueryKey(checkoutId, isAuthenticated),
    queryFn: async (): Promise<CheckoutNode | null> => {
      if (!checkoutId) return null;

      const response = await axiosInstance.post("", {
        query: GRAPHQL_QUERIES.CHECKOUT,
        variables: { id: checkoutId },
      });

      parseGraphqlErrors(response);

      const checkout = response.data?.data?.checkout as CheckoutNode | null;

      if (!checkout) {
        // Saleor returned null but cache has lines — keep UI populated; recovery may still work.
        const cached = getCheckoutFromCache(queryClient, checkoutId);
        if (cached?.lines?.length) {
          return cached;
        }
        clearCheckout();
        return null;
      }

      persistCheckout(checkout);
      return checkout;
    },
    enabled: !!checkoutId,
    staleTime: 30_000,
    retry: 1,
    refetchOnMount: true,
  });
};

export const useCheckoutCreate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CheckoutCreateInput): Promise<CheckoutMutationResult> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.CHECKOUT_CREATE,
        variables: { input },
      });

      parseGraphqlErrors(response);

      const data = response.data?.data?.checkoutCreate as CheckoutMutationResult;
      parseMutationErrors(data?.errors, "Failed to create checkout");

      return data;
    },
    onSuccess: (data) => {
      syncCheckoutCache(queryClient, data?.checkout);
    },
  });
};

export const useCheckoutLinesAdd = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: CheckoutLinesAddVariables): Promise<CheckoutMutationResult> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.CHECKOUT_LINES_ADD,
        variables: { id: variables.checkoutId, lines: variables.lines },
      });

      parseGraphqlErrors(response);

      const data = response.data?.data?.checkoutLinesAdd as CheckoutMutationResult;
      if (isCheckoutNotFound(data?.errors)) {
        throw new Error(CHECKOUT_EXPIRED_MESSAGE);
      }
      parseMutationErrors(data?.errors, "Failed to add lines to checkout");

      return data;
    },
    onSuccess: (data) => {
      syncCheckoutCache(queryClient, data?.checkout);
    },
  });
};

export const useCheckoutLinesUpdate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: CheckoutLinesUpdateVariables): Promise<CheckoutMutationResult> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.CHECKOUT_LINES_UPDATE,
        variables: { id: variables.checkoutId, lines: variables.lines },
      });

      parseGraphqlErrors(response);

      const data = response.data?.data?.checkoutLinesUpdate as CheckoutMutationResult;
      parseMutationErrors(data?.errors, "Failed to update checkout lines");

      return data;
    },
    onSuccess: (data) => {
      syncCheckoutCache(queryClient, data?.checkout);
    },
  });
};

export const useCheckoutLineDelete = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: CheckoutLineDeleteVariables): Promise<CheckoutMutationResult> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.CHECKOUT_LINE_DELETE,
        variables: { id: variables.checkoutId, lineId: variables.lineId },
      });

      parseGraphqlErrors(response);

      const data = response.data?.data?.checkoutLineDelete as CheckoutMutationResult;
      if (isCheckoutNotFound(data?.errors)) {
        throw new Error(CHECKOUT_EXPIRED_MESSAGE);
      }
      parseMutationErrors(data?.errors, "Failed to remove item from checkout");

      return data;
    },
    onSuccess: (data, variables) => {
      if (data?.checkout) {
        syncCheckoutCache(queryClient, data.checkout);
        return;
      }

      const current = getCheckoutFromCache(queryClient, variables.checkoutId);
      if (!current?.lines?.length) {
        clearCheckout();
        queryClient.removeQueries({ queryKey: [CHECKOUT_QUERY_ROOT] });
        return;
      }

      const nextLines = current.lines.filter((line) => line.id !== variables.lineId);
      syncCheckoutCache(queryClient, { ...current, lines: nextLines });
    },
  });
};

export const useCheckoutCustomerAttach = () => {
  return useMutation({
    mutationFn: async (checkoutId: string): Promise<CheckoutMutationResult> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.CHECKOUT_CUSTOMER_ATTACH,
        variables: { id: checkoutId },
      });

      parseGraphqlErrors(response);

      const data = response.data?.data?.checkoutCustomerAttach as CheckoutMutationResult;
      parseMutationErrors(data?.errors, "Failed to attach checkout to account");

      return data;
    },
  });
};

export const useCheckoutAddPromoCode = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      checkoutId,
      promoCode,
    }: {
      checkoutId: string;
      promoCode: string;
    }): Promise<CheckoutMutationResult> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.CHECKOUT_ADD_PROMO_CODE,
        variables: { id: checkoutId, promoCode: promoCode.trim() },
      });

      parseGraphqlErrors(response);

      const data = response.data?.data?.checkoutAddPromoCode as CheckoutMutationResult;
      parseMutationErrors(data?.errors, "Invalid or inapplicable coupon code");

      return data;
    },
    onSuccess: (data) => {
      syncCheckoutCache(queryClient, data?.checkout);
      queryClient.invalidateQueries({ queryKey: ["saleor-coupons"] });
    },
  });
};

export const useCheckoutRemovePromoCode = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      checkoutId,
      promoCode,
    }: {
      checkoutId: string;
      promoCode: string;
      skipCouponInvalidation?: boolean;
    }): Promise<CheckoutMutationResult> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.CHECKOUT_REMOVE_PROMO_CODE,
        variables: { id: checkoutId, promoCode },
      });

      parseGraphqlErrors(response);

      const data = response.data?.data?.checkoutRemovePromoCode as CheckoutMutationResult;
      parseMutationErrors(data?.errors, "Failed to remove coupon");

      return data;
    },
    onSuccess: (data, variables) => {
      syncCheckoutCache(queryClient, data?.checkout);
      if (!variables.skipCouponInvalidation) {
        queryClient.invalidateQueries({ queryKey: ["saleor-coupons"] });
      }
    },
  });
};

export { SALEOR_CHANNEL };
