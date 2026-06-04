import { useMutation, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS } from "@/api/apiRoutes";
import {
  clearCheckout,
  getCheckoutId,
  setCheckoutInCache,
  useCheckoutCreate,
} from "@/hooks/useCheckout";
import type { AddressListItem } from "@/types/address";
import type { CheckoutNode } from "@/utils/checkoutMapper";
import {
  applyAddressToCheckoutId as applyAddressToCheckoutOnSaleor,
  CHECKOUT_EXPIRED_MESSAGE,
} from "@/utils/checkoutAddress";
import type { PaymentGatewayOption, SavedPaymentMethod } from "@/types/payment";
import {
  chargeCheckoutBeforeComplete,
  formatCheckoutPaymentError,
  resolveCheckoutPayment,
} from "@/utils/checkoutPayment";
import { attachCheckoutCustomerToUser } from "@/utils/attachCheckoutCustomer";
import { recoverStaleCheckout } from "@/utils/checkoutRecovery";
import { isCheckoutRecoverableError } from "@/utils/checkoutErrors";
import { ensureGuestCheckoutEmail } from "@/utils/guestCheckout";
import { refreshShopDataAfterOrder } from "@/utils/refreshShopData";
import { tokenService } from "@/utils/tokenService";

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
    const first = errors[0];
    throw new Error(formatCheckoutPaymentError(first?.message || fallback, first?.code));
  }
};

const syncCheckout = (queryClient: ReturnType<typeof useQueryClient>, checkout: CheckoutNode | null) => {
  setCheckoutInCache(queryClient, checkout);
};

export interface CheckoutCompleteResult {
  orderId: string | null;
  orderNumber: string | null;
  paymentStatus: string | null;
  confirmationNeeded: boolean;
}

export const useCheckoutFlow = () => {
  const queryClient = useQueryClient();
  const checkoutCreate = useCheckoutCreate();

  const applyAddressMutation = useMutation({
    mutationFn: async (address: AddressListItem) => {
      let checkoutId = getCheckoutId();
      if (!checkoutId) throw new Error("Cart is empty.");

      try {
        const checkout = await applyAddressToCheckoutOnSaleor(checkoutId, address);
        syncCheckout(queryClient, checkout);
        return checkout;
      } catch (error) {
        if (!isCheckoutRecoverableError(error)) throw error;

        const recovered = await recoverStaleCheckout(queryClient, (input) =>
          checkoutCreate.mutateAsync(input),
        );
        const checkout = await applyAddressToCheckoutOnSaleor(recovered.id, address);
        syncCheckout(queryClient, checkout);
        return checkout;
      }
    },
  });

  const payAndCompleteMutation = useMutation({
    mutationFn: async (input: {
      selectedPaymentId: string;
      gateways: PaymentGatewayOption[];
      savedMethods?: SavedPaymentMethod[];
      totalAmount?: number;
    }): Promise<CheckoutCompleteResult> => {
      const checkoutId = getCheckoutId();
      if (!checkoutId) throw new Error("Cart is empty.");

      if (tokenService.isAuthenticated()) {
        await attachCheckoutCustomerToUser(queryClient);
      } else {
        await ensureGuestCheckoutEmail(checkoutId);
      }

      const resolved = resolveCheckoutPayment(
        input.selectedPaymentId,
        input.gateways,
        input.savedMethods ?? [],
      );

      await chargeCheckoutBeforeComplete({
        checkoutId,
        gatewayId: resolved.gatewayId,
        gatewayName: resolved.gatewayName,
        amount: input.totalAmount,
        paymentToken: resolved.paymentToken,
      });

      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.CHECKOUT_COMPLETE,
        variables: { id: checkoutId },
      });
      parseGraphqlErrors(response);

      const data = response.data?.data?.checkoutComplete;
      parseMutationErrors(data?.errors, "Could not place order.");

      if (!data?.order?.id) {
        throw new Error("Order was not created. The checkout may still be unpaid.");
      }

      return {
        orderId: data.order.id,
        orderNumber: data.order.number ?? null,
        paymentStatus: (data.order?.paymentStatus as string | undefined) ?? null,
        confirmationNeeded: Boolean(data.confirmationNeeded),
      };
    },
    onSuccess: async () => {
      clearCheckout();
      await refreshShopDataAfterOrder(queryClient);
    },
  });

  return {
    applyAddressToCheckout: applyAddressMutation.mutateAsync,
    payAndCompleteCheckout: payAndCompleteMutation.mutateAsync,
    isApplyingAddress: applyAddressMutation.isPending,
    isCompleting: payAndCompleteMutation.isPending,
  };
};
