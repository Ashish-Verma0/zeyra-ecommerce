import { setCheckoutId, setCheckoutToken } from "@/hooks/useCheckout";
import type { CheckoutNode } from "@/utils/checkoutMapper";

export function persistCheckoutToSession(checkout: CheckoutNode): void {
  setCheckoutToken(checkout.token);
  setCheckoutId(checkout.id);
}
