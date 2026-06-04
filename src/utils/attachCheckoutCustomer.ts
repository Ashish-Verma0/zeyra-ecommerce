import type { QueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS, GRAPHQL_QUERIES } from "@/api/apiRoutes";
import {
  getCheckoutFromCache,
  getCheckoutId,
  setCheckoutInCache,
} from "@/hooks/useCheckout";
import type { CheckoutNode } from "@/utils/checkoutMapper";
import { tokenService } from "@/utils/tokenService";

type MutationErrors = Array<{ message?: string; code?: string }> | undefined;

const ALREADY_ATTACHED_RE = /already attached/i;

const parseMutationErrors = (errors: MutationErrors, fallback: string) => {
  if (errors?.length) {
    const msg = errors[0]?.message || fallback;
    if (ALREADY_ATTACHED_RE.test(msg)) return "already_attached" as const;
    throw new Error(msg);
  }
  return null;
};

const parseTopLevelErrors = (
  response: { data?: { errors?: Array<{ message?: string }> } },
  fallback: string,
) => {
  if (response.data?.errors?.length) {
    const msg = response.data.errors[0]?.message || fallback;
    if (ALREADY_ATTACHED_RE.test(msg)) return "already_attached" as const;
    throw new Error(msg);
  }
  return null;
};

async function fetchCheckoutById(checkoutId: string): Promise<CheckoutNode | null> {
  const response = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.CHECKOUT,
    variables: { id: checkoutId },
  });
  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "Failed to load checkout");
  }
  return (response.data?.data?.checkout as CheckoutNode | null) ?? null;
}

async function ensureCheckoutEmail(
  checkoutId: string,
  checkout: CheckoutNode | null | undefined,
): Promise<CheckoutNode | null | undefined> {
  if (checkout?.email?.trim()) return checkout;

  const profileResponse = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.USER_PROFILE,
  });
  if (profileResponse.data?.errors?.length) {
    throw new Error(profileResponse.data.errors[0]?.message || "Failed to load profile");
  }
  const email = profileResponse.data?.data?.me?.email?.trim();
  if (!email) return checkout;

  const emailResponse = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.CHECKOUT_EMAIL_UPDATE,
    variables: { id: checkoutId, email },
  });
  if (emailResponse.data?.errors?.length) {
    throw new Error(emailResponse.data.errors[0]?.message || "Failed to set checkout email");
  }
  const emailData = emailResponse.data?.data?.checkoutEmailUpdate;
  parseMutationErrors(emailData?.errors, "Failed to set checkout email");
  return (emailData?.checkout as CheckoutNode | null | undefined) ?? checkout;
}

/**
 * Links guest checkout to logged-in customer and ensures `checkout.email` is set.
 * Safe to call multiple times — skips attach when checkout already has email / is attached.
 */
export async function attachCheckoutCustomerToUser(
  queryClient: QueryClient,
): Promise<CheckoutNode | null> {
  if (!tokenService.isAuthenticated()) return null;

  const checkoutId = getCheckoutId();
  if (!checkoutId) return null;

  let checkout = getCheckoutFromCache(queryClient, checkoutId) ?? (await fetchCheckoutById(checkoutId));

  if (checkout?.email?.trim()) {
    setCheckoutInCache(queryClient, checkout);
    return checkout;
  }

  const attachResponse = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.CHECKOUT_CUSTOMER_ATTACH,
    variables: { id: checkoutId },
  });

  const topLevel = parseTopLevelErrors(attachResponse, "Failed to attach checkout to account");
  if (topLevel !== "already_attached") {
    const attachData = attachResponse.data?.data?.checkoutCustomerAttach;
    const attachErr = parseMutationErrors(attachData?.errors, "Failed to attach checkout to account");
    if (attachErr !== "already_attached" && attachData?.checkout) {
      checkout = attachData.checkout as CheckoutNode;
    }
  }

  if (!checkout?.email?.trim()) {
    checkout = (await fetchCheckoutById(checkoutId)) ?? checkout;
  }

  checkout = (await ensureCheckoutEmail(checkoutId, checkout)) ?? checkout;
  setCheckoutInCache(queryClient, checkout);
  return checkout ?? null;
}
