import type { QueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS } from "@/api/apiRoutes";
import { clearCheckout } from "@/hooks/useCheckout";
import { clearPendingCoupon, clearUserAppliedVoucher } from "@/utils/cartPromoSession";
import { clearGuestCheckoutEmail } from "@/utils/guestCheckout";
import { tokenService } from "@/utils/tokenService";

/** Invalidate all refresh/access tokens for the logged-in user (Saleor). */
export async function deactivateAllSaleorTokens(): Promise<void> {
  if (!tokenService.isAuthenticated()) return;

  const response = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.TOKENS_DEACTIVATE_ALL,
  });

  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "Failed to end session on server");
  }

  const errors = response.data?.data?.tokensDeactivateAll?.errors;
  if (errors?.length) {
    throw new Error(errors[0]?.message || "Failed to end session on server");
  }
}

/** Clear local auth, cart session, and React Query cache. */
export function clearClientSession(queryClient: QueryClient): void {
  clearPendingCoupon();
  clearUserAppliedVoucher();
  clearGuestCheckoutEmail();
  clearCheckout();
  tokenService.clearTokens();
  queryClient.clear();
}

/**
 * Full sign-out: optional pre-mutation hook, Saleor `tokensDeactivateAll`, then wipe client state.
 * Run any metadata updates in `beforeDeactivate` while the access token is still valid.
 */
export async function performUserLogout(
  queryClient: QueryClient,
  options?: {
    skipServerDeactivate?: boolean;
    beforeDeactivate?: () => Promise<void>;
  },
): Promise<void> {
  if (options?.beforeDeactivate) {
    await options.beforeDeactivate();
  }

  if (!options?.skipServerDeactivate) {
    try {
      await deactivateAllSaleorTokens();
    } catch (error) {
      console.warn("Saleor tokensDeactivateAll failed:", error);
    }
  }

  clearClientSession(queryClient);
}
