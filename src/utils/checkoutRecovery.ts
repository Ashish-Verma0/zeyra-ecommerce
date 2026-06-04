import type { QueryClient } from "@tanstack/react-query";
import { SALEOR_CHANNEL } from "@/api/apiRoutes";
import {
  checkoutQueryKey,
  clearCheckout,
  getCheckoutFromCache,
  getCheckoutId,
  setCheckoutInCache,
  type CheckoutCreateInput,
  type CheckoutMutationResult,
} from "@/hooks/useCheckout";
import { persistCheckoutToSession } from "@/utils/checkoutSession";
import { CHECKOUT_EXPIRED_MESSAGE } from "@/utils/checkoutErrors";
import type { CheckoutNode } from "@/utils/checkoutMapper";

function collectLineInputs(cached: CheckoutNode | null | undefined) {
  return (
    cached?.lines
      ?.map((line) => ({
        variantId: line.variant.id,
        quantity: line.quantity,
      }))
      .filter((line) => line.variantId && line.quantity > 0) ?? []
  );
}

/**
 * Replaces a corrupt/expired checkout with a new one.
 * Creates the new checkout first, then swaps the session — cart stays non-empty in between.
 */
export async function recoverStaleCheckout(
  queryClient: QueryClient,
  createCheckout: (input: CheckoutCreateInput) => Promise<CheckoutMutationResult>,
): Promise<CheckoutNode> {
  const staleId = getCheckoutId();
  const cached = staleId ? getCheckoutFromCache(queryClient, staleId) : null;

  const lineInputs = collectLineInputs(cached);

  if (!lineInputs.length) {
    clearCheckout();
    if (staleId) {
      queryClient.removeQueries({ queryKey: checkoutQueryKey(staleId) });
    }
    throw new Error(CHECKOUT_EXPIRED_MESSAGE);
  }

  const data = await createCheckout({
    channel: SALEOR_CHANNEL,
    lines: lineInputs,
  });

  const checkout = data.checkout;
  if (!checkout) {
    throw new Error("Could not create a new cart. Please try again.");
  }

  if (staleId) {
    queryClient.removeQueries({ queryKey: checkoutQueryKey(staleId) });
  }

  persistCheckoutToSession(checkout);
  setCheckoutInCache(queryClient, checkout);

  return checkout;
}
