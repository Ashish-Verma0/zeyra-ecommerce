import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS } from "@/api/apiRoutes";
import type { AddressListItem } from "@/types/address";
import { formDataToSaleorAddress } from "@/utils/addressMapper";
import type { CheckoutNode } from "@/utils/checkoutMapper";
import {
  CHECKOUT_EXPIRED_MESSAGE,
  checkoutNotFoundMessage,
  isCheckoutNotFound,
} from "@/utils/checkoutErrors";
import { runCheckoutMutationWithRetry } from "@/utils/checkoutMutationLock";

const parseGraphqlErrors = (response: { data?: { errors?: Array<{ message?: string }> } }) => {
  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "GraphQL request failed");
  }
};

const parseMutationErrors = (
  errors: Array<{ message?: string; code?: string }> | undefined,
  fallback: string,
) => {
  if (errors?.length) {
    throw new Error(errors[0]?.message || fallback);
  }
};

/** First available method for a new address — avoids stale totals from old method IDs. */
export function pickDeliveryMethodId(
  checkout: CheckoutNode | null | undefined,
  preferredDeliveryMethodId?: string | null,
): string | null {
  const methods = checkout?.shippingMethods ?? [];
  if (!methods.length) return null;

  if (
    preferredDeliveryMethodId &&
    methods.some((m) => m.id === preferredDeliveryMethodId)
  ) {
    return preferredDeliveryMethodId;
  }

  return methods[0]?.id ?? null;
}

async function updateCheckoutDeliveryMethodInner(
  checkoutId: string,
  deliveryMethodId: string,
): Promise<CheckoutNode> {
  const deliveryResponse = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.CHECKOUT_DELIVERY_METHOD_UPDATE,
    variables: { id: checkoutId, deliveryMethodId },
  });
  parseGraphqlErrors(deliveryResponse);
  const deliveryData = deliveryResponse.data?.data?.checkoutDeliveryMethodUpdate;

  if (isCheckoutNotFound(deliveryData?.errors)) {
    throw new Error(checkoutNotFoundMessage(deliveryData?.errors));
  }

  parseMutationErrors(deliveryData?.errors, "Failed to set delivery method.");
  const checkout = deliveryData?.checkout as CheckoutNode;
  if (!checkout?.deliveryMethod?.id) {
    throw new Error("Shipping method could not be assigned.");
  }
  return checkout;
}

/** Already inside mutation lock — avoids deadlock from nested queue. */
export async function applyDeliveryMethodToCheckout(
  checkoutId: string,
  deliveryMethodId: string,
): Promise<CheckoutNode> {
  return updateCheckoutDeliveryMethodInner(checkoutId, deliveryMethodId);
}

export async function updateCheckoutDeliveryMethod(
  checkoutId: string,
  deliveryMethodId: string,
): Promise<CheckoutNode> {
  return runCheckoutMutationWithRetry(
    () => updateCheckoutDeliveryMethodInner(checkoutId, deliveryMethodId),
    2,
  );
}

async function applyAddressToCheckoutIdInner(
  checkoutId: string,
  address: AddressListItem,
  preferredDeliveryMethodId?: string | null,
): Promise<CheckoutNode> {
  const shippingAddress = formDataToSaleorAddress(address.formData);

  const shipResponse = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.CHECKOUT_SHIPPING_ADDRESS_UPDATE,
    variables: { id: checkoutId, shippingAddress },
  });
  parseGraphqlErrors(shipResponse);
  const shipData = shipResponse.data?.data?.checkoutShippingAddressUpdate;

  if (isCheckoutNotFound(shipData?.errors)) {
    throw new Error(checkoutNotFoundMessage(shipData?.errors));
  }

  parseMutationErrors(shipData?.errors, "Failed to set shipping address.");

  let checkout = shipData?.checkout as CheckoutNode;

  const methodId = pickDeliveryMethodId(checkout, preferredDeliveryMethodId);

  // Same method ID can keep old shipping price after address change — always re-apply.
  if (methodId) {
    checkout = await updateCheckoutDeliveryMethodInner(checkoutId, methodId);
  }

  const billResponse = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.CHECKOUT_BILLING_ADDRESS_UPDATE,
    variables: { id: checkoutId, billingAddress: shippingAddress },
  });
  parseGraphqlErrors(billResponse);
  const billData = billResponse.data?.data?.checkoutBillingAddressUpdate;

  if (isCheckoutNotFound(billData?.errors)) {
    throw new Error(checkoutNotFoundMessage(billData?.errors));
  }

  parseMutationErrors(billData?.errors, "Failed to set billing address.");

  const billCheckout = billData?.checkout as CheckoutNode | undefined;
  if (billCheckout && checkout) {
    return {
      ...billCheckout,
      shippingMethods: checkout.shippingMethods ?? billCheckout.shippingMethods,
      shippingPrice: checkout.shippingPrice ?? billCheckout.shippingPrice,
      deliveryMethod: checkout.deliveryMethod ?? billCheckout.deliveryMethod,
      totalPrice: checkout.totalPrice ?? billCheckout.totalPrice,
      discount: checkout.discount ?? billCheckout.discount,
      voucherCode: checkout.voucherCode ?? billCheckout.voucherCode,
    };
  }

  return checkout ?? billCheckout!;
}

/**
 * Sets shipping + billing address on checkout and assigns a delivery method.
 * Serialized via mutation lock — avoids Saleor races on rapid address switches.
 */
export async function applyAddressToCheckoutId(
  checkoutId: string,
  address: AddressListItem,
  preferredDeliveryMethodId?: string | null,
): Promise<CheckoutNode> {
  return runCheckoutMutationWithRetry(
    () => applyAddressToCheckoutIdInner(checkoutId, address, preferredDeliveryMethodId),
    2,
  );
}

export { CHECKOUT_EXPIRED_MESSAGE };
