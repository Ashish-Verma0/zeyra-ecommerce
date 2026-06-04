import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS, GRAPHQL_QUERIES } from "@/api/apiRoutes";
import { applyDeliveryMethodToCheckout } from "@/utils/checkoutAddress";
import type { CheckoutNode } from "@/utils/checkoutMapper";
import { runCheckoutMutationWithRetry } from "@/utils/checkoutMutationLock";

export interface SaleorAddressInput {
  firstName: string;
  lastName: string;
  streetAddress1: string;
  city: string;
  postalCode: string;
  country: string;
  countryArea: string;
  phone?: string;
}

/** Presets with countryArea — required by Saleor for IN/US and many regions. */
const SHIPPING_ADDRESS_PRESETS: SaleorAddressInput[] = [
  {
    firstName: "Guest",
    lastName: "Customer",
    streetAddress1: "123 Ring Road",
    city: "New Delhi",
    postalCode: "110001",
    country: "IN",
    countryArea: "Delhi",
    phone: "+919999999999",
  },
  {
    firstName: "Guest",
    lastName: "Customer",
    streetAddress1: "1 Main Street",
    city: "New York",
    postalCode: "10001",
    country: "US",
    countryArea: "NY",
    phone: "+12025551234",
  },
];

function getShippingAddressPresets(): SaleorAddressInput[] {
  const country = (import.meta.env.VITE_DEFAULT_SHIPPING_COUNTRY as string | undefined)?.trim();
  const countryArea = (import.meta.env.VITE_DEFAULT_SHIPPING_COUNTRY_AREA as string | undefined)?.trim();

  if (country && countryArea) {
    return [
      {
        firstName: "Guest",
        lastName: "Customer",
        streetAddress1: "1 Main Street",
        city: "City",
        postalCode: "000000",
        country,
        countryArea,
        phone: "+919999999999",
      },
      ...SHIPPING_ADDRESS_PRESETS,
    ];
  }

  return SHIPPING_ADDRESS_PRESETS;
}

function parseGraphqlErrors(response: { data?: { errors?: Array<{ message?: string }> } }): void {
  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "GraphQL request failed");
  }
}

function formatMutationErrors(
  errors: Array<{ field?: string | null; message?: string }> | undefined,
  fallback: string,
): string {
  if (!errors?.length) return fallback;
  const parts = errors.map((e) => {
    const field = e.field?.trim();
    return field ? `${field}: ${e.message}` : (e.message ?? fallback);
  });
  return parts.join(" ");
}

function parseMutationErrors(
  errors: Array<{ field?: string | null; message?: string }> | undefined,
  fallback: string,
): void {
  if (errors?.length) {
    throw new Error(formatMutationErrors(errors, fallback));
  }
}

export function hasCheckoutDeliveryMethod(checkout: CheckoutNode | null | undefined): boolean {
  return Boolean(checkout?.deliveryMethod?.id);
}

async function fetchCheckout(checkoutId: string): Promise<CheckoutNode | null> {
  const response = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.CHECKOUT,
    variables: { id: checkoutId },
  });
  parseGraphqlErrors(response);
  return (response.data?.data?.checkout as CheckoutNode | null) ?? null;
}

async function trySetShippingAddress(
  checkoutId: string,
  shippingAddress: SaleorAddressInput,
): Promise<CheckoutNode | null> {
  const addressResponse = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.CHECKOUT_SHIPPING_ADDRESS_UPDATE,
    variables: { id: checkoutId, shippingAddress },
  });
  parseGraphqlErrors(addressResponse);
  const addressData = addressResponse.data?.data?.checkoutShippingAddressUpdate;
  if (addressData?.errors?.length) {
    return null;
  }
  return (addressData?.checkout as CheckoutNode) ?? null;
}

/** Saleor shipping vouchers need a delivery method on checkout before promo apply. */
export async function ensureCheckoutHasDeliveryMethod(
  checkoutId: string,
  checkout?: CheckoutNode | null,
): Promise<CheckoutNode> {
  return runCheckoutMutationWithRetry(
    () => ensureCheckoutHasDeliveryMethodInner(checkoutId, checkout),
    2,
  );
}

async function ensureCheckoutHasDeliveryMethodInner(
  checkoutId: string,
  checkout?: CheckoutNode | null,
): Promise<CheckoutNode> {
  let current = checkout ?? (await fetchCheckout(checkoutId));
  if (!current) {
    throw new Error("Checkout not found.");
  }

  if (current.deliveryMethod?.id) {
    return current;
  }

  if (!current.shippingAddress?.country?.code) {
    const presets = getShippingAddressPresets();
    let lastError = "Could not set shipping address for this coupon.";

    for (const preset of presets) {
      const updated = await trySetShippingAddress(checkoutId, preset);
      if (updated) {
        current = updated;
        break;
      }
    }

    if (!current.shippingAddress?.country?.code) {
      const probe = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.CHECKOUT_SHIPPING_ADDRESS_UPDATE,
        variables: { id: checkoutId, shippingAddress: presets[0] },
      });
      const probeData = probe.data?.data?.checkoutShippingAddressUpdate;
      if (probeData?.errors?.length) {
        lastError = formatMutationErrors(
          probeData.errors,
          "Could not set shipping address for this coupon.",
        );
      }
      throw new Error(lastError);
    }
  }

  let methods = current?.shippingMethods ?? [];
  if (!methods.length) {
    current = (await fetchCheckout(checkoutId)) ?? current;
    methods = current?.shippingMethods ?? [];
  }

  const methodId = methods[0]?.id;
  if (!methodId) {
    throw new Error(
      "No shipping method is available for your cart. Add a delivery address at checkout, then try again.",
    );
  }

  return applyDeliveryMethodToCheckout(checkoutId, methodId);
}
