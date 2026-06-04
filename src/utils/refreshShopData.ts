import type { QueryClient } from "@tanstack/react-query";
import { CHECKOUT_QUERY_ROOT } from "@/hooks/useCheckout";
import { attachCheckoutCustomerToUser } from "@/utils/attachCheckoutCustomer";
import { syncUserCheckoutAcrossDevices } from "@/utils/syncUserCheckout";
import { addressesQueryKey } from "@/hooks/useAddresses";
import { paymentMethodsQueryKey } from "@/hooks/usePaymentMethods";
import { securitySessionsQueryKey } from "@/hooks/useSecuritySessions";
import { walletQueryKey } from "@/hooks/useWallet";
import { mergeGuestWishlistToAccount, WISHLIST_QUERY_ROOT } from "@/hooks/useWishlist";
import { ordersQueryKey } from "@/hooks/useOrders";

const invalidateAndRefetchActive = async (
  queryClient: QueryClient,
  queryKey: readonly unknown[],
) => {
  await queryClient.invalidateQueries({ queryKey });
  await queryClient.refetchQueries({ queryKey, type: "active" });
};

/** After login — refresh cart, profile, addresses, payments, wallet, wishlist, coupons. */
export const refreshShopDataAfterLogin = async (queryClient: QueryClient) => {
  try {
    await attachCheckoutCustomerToUser(queryClient);
  } catch {
    /* CartProvider effect may retry; payment step also ensures email */
  }

  try {
    await syncUserCheckoutAcrossDevices(queryClient);
  } catch {
    /* CartProvider effect may retry */
  }

  try {
    await mergeGuestWishlistToAccount(queryClient);
  } catch {
    /* WishlistProvider may retry merge on auth change */
  }

  await Promise.all([
    invalidateAndRefetchActive(queryClient, ["user"]),
    invalidateAndRefetchActive(queryClient, [WISHLIST_QUERY_ROOT]),
    invalidateAndRefetchActive(queryClient, addressesQueryKey),
    invalidateAndRefetchActive(queryClient, paymentMethodsQueryKey),
    invalidateAndRefetchActive(queryClient, securitySessionsQueryKey),
    invalidateAndRefetchActive(queryClient, walletQueryKey),
    invalidateAndRefetchActive(queryClient, [CHECKOUT_QUERY_ROOT]),
    invalidateAndRefetchActive(queryClient, ["saleor-coupons"]),
  ]);
};

/** After order placed — clear stale checkout cache and refresh orders + related data. */
export const refreshShopDataAfterOrder = async (queryClient: QueryClient) => {
  queryClient.removeQueries({ queryKey: [CHECKOUT_QUERY_ROOT] });
  await Promise.all([
    invalidateAndRefetchActive(queryClient, ordersQueryKey),
    invalidateAndRefetchActive(queryClient, ["user"]),
    invalidateAndRefetchActive(queryClient, walletQueryKey),
    invalidateAndRefetchActive(queryClient, ["saleor-coupons"]),
    invalidateAndRefetchActive(queryClient, [WISHLIST_QUERY_ROOT]),
  ]);
};
