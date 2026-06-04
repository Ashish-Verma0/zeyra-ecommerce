import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS } from "@/api/apiRoutes";
import type { CheckoutNode } from "@/utils/checkoutMapper";

export const GUEST_CHECKOUT_EMAIL_KEY = "guest_checkout_email";

export function getGuestCheckoutEmail(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem(GUEST_CHECKOUT_EMAIL_KEY)?.trim() ?? "";
}

export function setGuestCheckoutEmail(email: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(GUEST_CHECKOUT_EMAIL_KEY, email.trim());
}

export function clearGuestCheckoutEmail(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(GUEST_CHECKOUT_EMAIL_KEY);
}

export function isValidGuestEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export async function updateCheckoutEmailOnSaleor(
  checkoutId: string,
  email: string,
): Promise<CheckoutNode | null> {
  const response = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.CHECKOUT_EMAIL_UPDATE,
    variables: { id: checkoutId, email: email.trim() },
  });

  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "Failed to set checkout email");
  }

  const data = response.data?.data?.checkoutEmailUpdate;
  if (data?.errors?.length) {
    throw new Error(data.errors[0]?.message || "Failed to set checkout email");
  }

  return (data?.checkout as CheckoutNode | null) ?? null;
}

/** Saleor guest checkout needs email before address/payment/complete. */
export async function ensureGuestCheckoutEmail(
  checkoutId: string,
  email?: string,
): Promise<CheckoutNode | null> {
  const resolved = (email ?? getGuestCheckoutEmail()).trim();
  if (!resolved) {
    throw new Error("Email is required for guest checkout.");
  }
  if (!isValidGuestEmail(resolved)) {
    throw new Error("Enter a valid email address.");
  }
  setGuestCheckoutEmail(resolved);
  return updateCheckoutEmailOnSaleor(checkoutId, resolved);
}
