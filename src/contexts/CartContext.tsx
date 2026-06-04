import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { SALEOR_CHANNEL } from "@/api/apiRoutes";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { attachCheckoutCustomerToUser } from "@/utils/attachCheckoutCustomer";
import { syncUserCheckoutAcrossDevices } from "@/utils/syncUserCheckout";
import { mapCheckoutToCartItems, type CheckoutNode } from "@/utils/checkoutMapper";
import {
  computeCheckoutSummary,
  type CheckoutSummary,
} from "@/utils/checkoutSummary";
import {
  setCheckoutInCache,
  clearCheckout,
  getCheckoutFromCache,
  getCheckoutId,
  useCheckoutAddPromoCode,
  useCheckoutCreate,
  useCheckoutLineDelete,
  useCheckoutLinesAdd,
  useCheckoutLinesUpdate,
  useCheckoutQuery,
  useCheckoutRemovePromoCode,
  useCheckoutSessionId,
} from "@/hooks/useCheckout";
import type { VoucherApplyType } from "@/types/coupon";
import type { AddressListItem } from "@/types/address";
import { ensureCheckoutHasDeliveryMethod } from "@/utils/checkoutShipping";
import { applyAddressToCheckoutId } from "@/utils/checkoutAddress";
import {
  CHECKOUT_EXPIRED_MESSAGE,
  isCheckoutNotFound,
  isCheckoutRecoverableError,
} from "@/utils/checkoutErrors";
import { recoverStaleCheckout } from "@/utils/checkoutRecovery";
import { runCheckoutMutationWithRetry } from "@/utils/checkoutMutationLock";
import { useQueryClient } from "@tanstack/react-query";

export interface CartItem {
  id: string;
  productId: string;
  categoryId: string | null;
  variantId: string | null;
  variantName: string | null;
  color: string | null;
  name: string;
  image: string;
  price: number;
  currency: string;
  quantity: number;
  sku?: string;
}

interface CartContextType {
  items: CartItem[];
  checkout: CheckoutNode | null | undefined;
  summary: CheckoutSummary | null;
  isLoading: boolean;
  isMutating: boolean;
  isPromoMutating: boolean;
  addToCart: (item: Omit<CartItem, "id">) => Promise<void>;
  removeFromCart: (id: string) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  applyPromoCode: (
    code: string,
    options?: {
      voucherType?: VoucherApplyType;
      shippingAddress?: AddressListItem | null;
      /** Address already synced on checkout (e.g. address-step preview) — only re-add voucher. */
      skipAddressSync?: boolean;
    },
  ) => Promise<void>;
  removePromoCode: (code?: string) => Promise<void>;
  /** Address step: single flow — address sync + shipping voucher refresh (avoids duplicate calls). */
  refreshShippingVoucherAddress: (
    address: AddressListItem,
    promoCode: string,
  ) => Promise<CheckoutNode>;
  /** Re-apply selected address + refresh delivery method (shipping voucher / address step). */
  syncCheckoutShippingAddress: (address: AddressListItem) => Promise<void>;
  getTotalItems: () => number;
  getTotalPrice: () => number;
  getCurrency: () => string;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const checkoutSessionId = useCheckoutSessionId();
  const { data: checkout, isLoading, isFetching } = useCheckoutQuery();
  const checkoutCreate = useCheckoutCreate();
  const checkoutLinesAdd = useCheckoutLinesAdd();
  const checkoutLinesUpdate = useCheckoutLinesUpdate();
  const checkoutLineDelete = useCheckoutLineDelete();
  const checkoutAddPromoCode = useCheckoutAddPromoCode();
  const checkoutRemovePromoCode = useCheckoutRemovePromoCode();

  const items = useMemo(() => {
    if (!checkoutSessionId) return [];
    return mapCheckoutToCartItems(checkout ?? null);
  }, [checkout, checkoutSessionId]);
  const summary = useMemo(() => computeCheckoutSummary(checkout), [checkout]);

  const isMutating =
    checkoutCreate.isPending ||
    checkoutLinesAdd.isPending ||
    checkoutLinesUpdate.isPending ||
    checkoutLineDelete.isPending;

  const isPromoMutating =
    checkoutAddPromoCode.isPending || checkoutRemovePromoCode.isPending;

  const customerAttachedRef = useRef<string | null>(null);
  const checkoutSyncedRef = useRef(false);
  const healAttemptedRef = useRef(false);

  /** Corrupt checkout session: silently heal when UI is empty but cache still has lines. */
  useEffect(() => {
    if (!isAuthenticated || isLoading || isFetching || healAttemptedRef.current) return;

    const checkoutId = getCheckoutId();
    if (!checkoutId || items.length > 0) return;

    const cached = getCheckoutFromCache(queryClient, checkoutId);
    if (!cached?.lines?.length) return;

    healAttemptedRef.current = true;
    void recoverStaleCheckout(queryClient, (input) => checkoutCreate.mutateAsync(input))
      .then(() => {
        healAttemptedRef.current = false;
      })
      .catch(() => {
        healAttemptedRef.current = false;
      });
  }, [
    isAuthenticated,
    isLoading,
    isFetching,
    items.length,
    checkout?.id,
    queryClient,
    checkoutCreate,
  ]);

  useEffect(() => {
    if (!isAuthenticated) {
      customerAttachedRef.current = null;
      checkoutSyncedRef.current = false;
      return;
    }

    if (checkoutSyncedRef.current) return;
    checkoutSyncedRef.current = true;

    void (async () => {
      try {
        await attachCheckoutCustomerToUser(queryClient);
        await syncUserCheckoutAcrossDevices(queryClient);
      } catch {
        checkoutSyncedRef.current = false;
      }
    })();
  }, [isAuthenticated, queryClient]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const checkoutId = getCheckoutId();
    if (!checkoutId || customerAttachedRef.current === checkoutId) return;

    if (checkout?.email?.trim()) {
      customerAttachedRef.current = checkoutId;
      return;
    }

    customerAttachedRef.current = checkoutId;
    void attachCheckoutCustomerToUser(queryClient).catch(() => {
      customerAttachedRef.current = null;
    });
  }, [isAuthenticated, checkout?.id, checkout?.email, queryClient]);

  const syncLineToCheckout = useCallback(
    async (item: Omit<CartItem, "id">) => {
      if (!item.variantId) {
        throw new Error("Variant is required to add this product to cart");
      }

      const lineInput = { variantId: item.variantId, quantity: item.quantity };
      let checkoutId = getCheckoutId();

      const addOrUpdate = async () => {
        const id = getCheckoutId();
        if (!id) {
          await checkoutCreate.mutateAsync({
            channel: SALEOR_CHANNEL,
            lines: [lineInput],
          });
          return;
        }

        await runCheckoutMutationWithRetry(async () => {
          const currentId = getCheckoutId() ?? id;
          const existing = items.find((i) => i.variantId === item.variantId);
          if (existing) {
            const result = await checkoutLinesUpdate.mutateAsync({
              checkoutId: currentId,
              lines: [{ lineId: existing.id, quantity: existing.quantity + item.quantity }],
            });
            if (isCheckoutNotFound(result?.errors)) {
              throw new Error(CHECKOUT_EXPIRED_MESSAGE);
            }
          } else {
            const result = await checkoutLinesAdd.mutateAsync({
              checkoutId: currentId,
              lines: [lineInput],
            });
            if (isCheckoutNotFound(result?.errors)) {
              throw new Error(CHECKOUT_EXPIRED_MESSAGE);
            }
          }
        }, 2);
      };

      try {
        await addOrUpdate();
      } catch (error) {
        if (!isCheckoutRecoverableError(error)) throw error;

        await recoverStaleCheckout(queryClient, (input) => checkoutCreate.mutateAsync(input));
        await addOrUpdate();
      }
    },
    [items, checkoutCreate, checkoutLinesAdd, checkoutLinesUpdate, queryClient],
  );

  const addToCart = useCallback(
    async (item: Omit<CartItem, "id">) => {
      await syncLineToCheckout(item);
    },
    [syncLineToCheckout],
  );

  const runLineMutationWithRecovery = useCallback(
    async <T,>(run: (checkoutId: string) => Promise<T>): Promise<T> => {
      let checkoutId = getCheckoutId();
      if (!checkoutId) {
        throw new Error(CHECKOUT_EXPIRED_MESSAGE);
      }

      try {
        return await run(checkoutId);
      } catch (error) {
        if (!isCheckoutRecoverableError(error)) throw error;

        await recoverStaleCheckout(queryClient, (input) => checkoutCreate.mutateAsync(input));
        checkoutId = getCheckoutId();
        if (!checkoutId) throw new Error(CHECKOUT_EXPIRED_MESSAGE);
        return run(checkoutId);
      }
    },
    [checkoutCreate, queryClient],
  );

  const removeFromCart = useCallback(
    async (lineId: string) => {
      await runLineMutationWithRecovery(async (checkoutId) => {
        const result = await checkoutLineDelete.mutateAsync({ checkoutId, lineId });
        if (isCheckoutNotFound(result?.errors)) {
          throw new Error(CHECKOUT_EXPIRED_MESSAGE);
        }
        return result;
      });
    },
    [checkoutLineDelete, runLineMutationWithRecovery],
  );

  const updateQuantity = useCallback(
    async (lineId: string, quantity: number) => {
      if (quantity <= 0) {
        await removeFromCart(lineId);
        return;
      }

      await runLineMutationWithRecovery(async (checkoutId) => {
        const result = await checkoutLinesUpdate.mutateAsync({
          checkoutId,
          lines: [{ lineId, quantity }],
        });
        if (isCheckoutNotFound(result?.errors)) {
          throw new Error(CHECKOUT_EXPIRED_MESSAGE);
        }
        return result;
      });
    },
    [checkoutLinesUpdate, removeFromCart, runLineMutationWithRecovery],
  );

  const clearCart = useCallback(async () => {
    const checkoutId = getCheckoutId();
    if (checkoutId && items.length) {
      for (const item of items) {
        await checkoutLineDelete.mutateAsync({ checkoutId, lineId: item.id });
      }
    }
    clearCheckout();
  }, [items, checkoutLineDelete]);

  const getTotalItems = useCallback(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items],
  );

  const getCurrency = useCallback(
    () => summary?.currency ?? (items.length > 0 ? items[0].currency : "USD"),
    [summary, items],
  );

  const getTotalPrice = useCallback(
    () => summary?.checkoutTotal ?? items.reduce((t, i) => t + i.price * i.quantity, 0),
    [summary, items],
  );

  const applyPromoCode = useCallback(
    async (
      code: string,
      options?: {
        voucherType?: VoucherApplyType;
        shippingAddress?: AddressListItem | null;
        skipAddressSync?: boolean;
      },
    ) => {
      const runPromo = async () => {
        const checkoutId = getCheckoutId();
        if (!checkoutId) {
          throw new Error("Cart is empty. Add items before applying a coupon.");
        }

        if (options?.voucherType === "SHIPPING" && !options.skipAddressSync) {
          if (options.shippingAddress) {
            const updatedCheckout = await applyAddressToCheckoutId(
              checkoutId,
              options.shippingAddress,
            );
            setCheckoutInCache(queryClient, updatedCheckout);
          } else {
            const updatedCheckout = await ensureCheckoutHasDeliveryMethod(
              checkoutId,
              checkout,
            );
            setCheckoutInCache(queryClient, updatedCheckout);
          }
        }

        const id = getCheckoutId();
        if (!id) throw new Error("Cart is empty. Add items before applying a coupon.");
        await checkoutAddPromoCode.mutateAsync({ checkoutId: id, promoCode: code });
      };

      try {
        await runPromo();
      } catch (error) {
        if (!isCheckoutRecoverableError(error)) throw error;
        await recoverStaleCheckout(queryClient, (input) => checkoutCreate.mutateAsync(input));
        await runPromo();
      }
    },
    [checkout, checkoutAddPromoCode, checkoutCreate, queryClient],
  );

  const removePromoCode = useCallback(
    async (code?: string) => {
      const checkoutId = getCheckoutId();
      const promoCode = code ?? checkout?.voucherCode;
      if (!checkoutId || !promoCode) return;
      await checkoutRemovePromoCode.mutateAsync({ checkoutId, promoCode });
    },
    [checkoutRemovePromoCode, checkout?.voucherCode],
  );

  const refreshShippingVoucherAddress = useCallback(
    async (address: AddressListItem, promoCode: string): Promise<CheckoutNode> => {
      const runRefresh = async (): Promise<CheckoutNode> => {
        const checkoutId = getCheckoutId();
        if (!checkoutId) {
          throw new Error("Cart is empty. Add items before updating address.");
        }

        let updated = await applyAddressToCheckoutId(checkoutId, address);
        setCheckoutInCache(queryClient, updated);

        const code = promoCode.trim().toUpperCase();
        if (updated.voucherCode?.toUpperCase() === code) {
          await checkoutRemovePromoCode.mutateAsync({
            checkoutId,
            promoCode: code,
            skipCouponInvalidation: true,
          });
        }

        const result = await checkoutAddPromoCode.mutateAsync({ checkoutId, promoCode: code });
        const finalCheckout = (result.checkout ?? updated) as CheckoutNode;
        setCheckoutInCache(queryClient, finalCheckout);
        return finalCheckout;
      };

      try {
        return await runRefresh();
      } catch (error) {
        if (!isCheckoutRecoverableError(error)) throw error;
        await recoverStaleCheckout(queryClient, (input) => checkoutCreate.mutateAsync(input));
        return runRefresh();
      }
    },
    [checkoutAddPromoCode, checkoutCreate, checkoutRemovePromoCode, queryClient],
  );

  const syncCheckoutShippingAddress = useCallback(
    async (address: AddressListItem) => {
      const checkoutId = getCheckoutId();
      if (!checkoutId) return;
      const updated = await applyAddressToCheckoutId(checkoutId, address);
      setCheckoutInCache(queryClient, updated);
    },
    [queryClient],
  );

  const value = useMemo(
    () => ({
      items,
      checkout,
      summary,
      isLoading: isLoading || isFetching,
      isMutating,
      isPromoMutating,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      applyPromoCode,
      removePromoCode,
      refreshShippingVoucherAddress,
      syncCheckoutShippingAddress,
      getTotalItems,
      getTotalPrice,
      getCurrency,
    }),
    [
      items,
      checkout,
      summary,
      isLoading,
      isFetching,
      isMutating,
      isPromoMutating,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      applyPromoCode,
      removePromoCode,
      refreshShippingVoucherAddress,
      syncCheckoutShippingAddress,
      getTotalItems,
      getTotalPrice,
      getCurrency,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
