import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildAddressSyncKey } from "@/utils/addressFormHydration";
import { useAuth } from "@/hooks/useAuth";
import { useCoupons } from "@/hooks/useCoupons";
import { useCart } from "@/contexts/CartContext";
import type { CartItem } from "@/contexts/CartContext";
import type { CheckoutSummary } from "@/utils/checkoutSummary";
import type { CheckoutNode } from "@/utils/checkoutMapper";
import type { AddressListItem } from "@/types/address";
import type { VoucherApplyType } from "@/types/coupon";
import {
  clearPendingCoupon,
  clearUserAppliedVoucher,
  getPendingCoupon,
  getUserAppliedVoucher,
  getUserAppliedVoucherType,
  setPendingCoupon,
  setUserAppliedVoucher,
  type PendingCoupon,
} from "@/utils/cartPromoSession";
import { getPromoCodeErrorMessage } from "@/utils/promoCodeErrors";
import { useAuthModal } from "@/contexts/AuthModalContext";
import { useToast } from "@/hooks/use-toast";

type UseCartPromoOptions = {
  cartItems: CartItem[];
  checkout: CheckoutNode | null | undefined;
  summary: CheckoutSummary | null;
  shippingAmount: number;
  /** User default shipping address — required for free-shipping coupons. */
  defaultAddress?: AddressListItem | null;
  /** Whether the user has any saved addresses. */
  hasAddresses?: boolean;
  /** Currently selected address on the address step (for shipping coupon re-apply). */
  selectedCheckoutAddress?: AddressListItem | null;
  /** Address shipping preview is still calculating — defer coupon re-apply until ready. */
  isShippingPreviewStale?: boolean;
  /** Address-step preview handles combined refresh — skip duplicate promo sync. */
  addressPreviewHandlesShippingVoucher?: boolean;
  /**
   * When false (cart step), free-shipping uses account default only — not a stale cart selection.
   * When true (address step), uses the address the user picked at checkout.
   */
  useSelectedAddressForShippingVoucher?: boolean;
};

export function useCartPromo({
  cartItems,
  checkout,
  summary,
  shippingAmount,
  defaultAddress = null,
  hasAddresses = false,
  selectedCheckoutAddress = null,
  isShippingPreviewStale = false,
  addressPreviewHandlesShippingVoucher = false,
  useSelectedAddressForShippingVoucher = false,
}: UseCartPromoOptions) {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const { openLogin } = useAuthModal();
  const { applyPromoCode, removePromoCode, isPromoMutating, refreshShippingVoucherAddress } =
    useCart();

  const checkoutVoucher = checkout?.voucherCode ?? null;
  const userAppliedVoucher = getUserAppliedVoucher();
  const appliedVoucherCode =
    isAuthenticated &&
    checkoutVoucher &&
    userAppliedVoucher &&
    checkoutVoucher.toUpperCase() === userAppliedVoucher
      ? checkoutVoucher
      : null;

  const {
    applicableCoupons,
    featuredCoupon,
    findCouponByCode,
    isLoading: couponsLoading,
    error: couponsError,
  } = useCoupons(cartItems, appliedVoucherCode, { shippingAmount });

  const appliedCoupon = appliedVoucherCode
    ? findCouponByCode(appliedVoucherCode)
    : null;

  const [pendingCoupon, setPendingCouponState] = useState<PendingCoupon | null>(() =>
    isAuthenticated ? null : getPendingCoupon(),
  );
  const [isCouponRefreshing, setIsCouponRefreshing] = useState(false);

  const strippedForGuestRef = useRef<string | null>(null);
  const strippedStaleVoucherRef = useRef<string | null>(null);
  const strippedNoAddressRef = useRef<string | null>(null);
  const pendingApplyRef = useRef(false);
  const reapplyVoucherRef = useRef(false);
  const lastReapplyKeyRef = useRef<string | null>(null);

  const defaultAddressSyncKey = useMemo(
    () => buildAddressSyncKey(defaultAddress),
    [defaultAddress],
  );
  const selectedAddressSyncKey = useMemo(
    () => buildAddressSyncKey(selectedCheckoutAddress),
    [selectedCheckoutAddress],
  );

  const markReapplyDone = useCallback(
    (address: AddressListItem | null | undefined, code: string) => {
      if (!checkout?.id) return;
      lastReapplyKeyRef.current = `${checkout.id}:${buildAddressSyncKey(address)}:${code.toUpperCase()}`;
    },
    [checkout?.id],
  );

  const couponDiscount =
    isAuthenticated && appliedVoucherCode ? (summary?.couponDiscount ?? 0) : 0;
  const discountName =
    isAuthenticated && appliedVoucherCode ? (summary?.discountName ?? null) : null;

  const syncPendingFromStorage = useCallback(() => {
    if (isAuthenticated) {
      setPendingCouponState(null);
      return;
    }
    setPendingCouponState(getPendingCoupon());
  }, [isAuthenticated]);

  useEffect(() => {
    syncPendingFromStorage();
  }, [syncPendingFromStorage, isAuthenticated]);

  useEffect(() => {
    lastReapplyKeyRef.current = null;
    strippedNoAddressRef.current = null;
  }, [checkout?.id]);

  /** No saved addresses — drop shipping voucher from checkout (keep session code for re-apply). */
  useEffect(() => {
    if (!isAuthenticated || !checkout?.id || isPromoMutating) {
      return;
    }

    const userCode = getUserAppliedVoucher();
    if (!userCode) {
      strippedNoAddressRef.current = null;
      return;
    }

    const voucherType = getUserAppliedVoucherType() ?? findCouponByCode(userCode)?.type;
    if (voucherType !== "SHIPPING") {
      strippedNoAddressRef.current = null;
      return;
    }

    if (hasAddresses) {
      strippedNoAddressRef.current = null;
      return;
    }

    if (!checkout.voucherCode) {
      strippedNoAddressRef.current = userCode;
      return;
    }

    if (strippedNoAddressRef.current === userCode) return;

    lastReapplyKeyRef.current = null;
    strippedNoAddressRef.current = userCode;
    setIsCouponRefreshing(true);

    void removePromoCode(userCode)
      .catch(() => {
        strippedNoAddressRef.current = null;
      })
      .finally(() => {
        setIsCouponRefreshing(false);
      });
  }, [
    isAuthenticated,
    checkout?.id,
    checkout?.voucherCode,
    hasAddresses,
    isPromoMutating,
    removePromoCode,
    findCouponByCode,
  ]);

  /** Guest / logout: remove Saleor voucher so summary is not pre-discounted. */
  useEffect(() => {
    if (isAuthenticated) {
      strippedForGuestRef.current = null;
      return;
    }

    const code = checkoutVoucher;
    if (!code) return;
    if (strippedForGuestRef.current === code) return;

    strippedForGuestRef.current = code;
    void removePromoCode(code).catch(() => {
      strippedForGuestRef.current = null;
    });
  }, [isAuthenticated, checkoutVoucher, removePromoCode]);

  /** Remove voucher on checkout that user did not apply in this session (stale / cross-device). */
  useEffect(() => {
    if (!isAuthenticated) {
      strippedStaleVoucherRef.current = null;
      return;
    }

    const code = checkoutVoucher;
    if (!code) {
      strippedStaleVoucherRef.current = null;
      return;
    }

    const userApplied = getUserAppliedVoucher();
    if (userApplied && userApplied === code.toUpperCase()) return;
    if (strippedStaleVoucherRef.current === code) return;

    strippedStaleVoucherRef.current = code;
    void removePromoCode(code).catch(() => {
      strippedStaleVoucherRef.current = null;
    });
  }, [isAuthenticated, checkoutVoucher, removePromoCode]);

  /** After login: apply coupon user selected while guest. */
  useEffect(() => {
    if (!isAuthenticated || pendingApplyRef.current) return;

    const pending = getPendingCoupon();
    if (!pending) return;

    if (checkoutVoucher?.toUpperCase() === pending.code.toUpperCase()) {
      clearPendingCoupon();
      setPendingCouponState(null);
      return;
    }

    // Shipping coupons need a default address; keep pending until one is available.
    if (pending.type === "SHIPPING" && !defaultAddress) {
      return;
    }

    pendingApplyRef.current = true;
    void applyPromoCode(pending.code, {
      voucherType: pending.type,
      shippingAddress: pending.type === "SHIPPING" ? defaultAddress : undefined,
    })
      .then(() => {
        setUserAppliedVoucher(pending.code, pending.type);
        clearPendingCoupon();
        setPendingCouponState(null);
        markReapplyDone(
          pending.type === "SHIPPING" ? defaultAddress : null,
          pending.code,
        );
        toast({
          title: "Coupon applied",
          description: `${pending.code} has been applied to your cart.`,
        });
      })
      .catch((error) => {
        toast({
          title: "Coupon not applied",
          description: getPromoCodeErrorMessage(error, pending.type),
          variant: "destructive",
        });
      })
      .finally(() => {
        pendingApplyRef.current = false;
      });
  }, [isAuthenticated, checkout?.id, checkoutVoucher, applyPromoCode, toast, defaultAddress, markReapplyDone]);

  /**
   * Saleor shipping voucher discount can go stale after an address change.
   * Address-step preview handles combined refresh — this effect covers cart/fallback only.
   */
  useEffect(() => {
    if (!isAuthenticated || !checkout?.id || isPromoMutating || isShippingPreviewStale) {
      return;
    }

    const userCode = getUserAppliedVoucher();
    if (!userCode) return;

    const voucherType = getUserAppliedVoucherType() ?? findCouponByCode(userCode)?.type;
    if (!voucherType) return;

    if (voucherType === "SHIPPING" && !hasAddresses) return;

    const shippingAddress =
      voucherType === "SHIPPING"
        ? useSelectedAddressForShippingVoucher
          ? (selectedCheckoutAddress ?? defaultAddress)
          : defaultAddress
        : undefined;

    if (voucherType === "SHIPPING" && !shippingAddress) return;

    const reapplyKey = `${checkout.id}:${buildAddressSyncKey(shippingAddress)}:${userCode}`;
    if (lastReapplyKeyRef.current === reapplyKey) return;

    if (reapplyVoucherRef.current) return;

    const voucherOnCheckout = checkout.voucherCode?.toUpperCase() === userCode;

    if (voucherOnCheckout && voucherType !== "SHIPPING") {
      lastReapplyKeyRef.current = reapplyKey;
      return;
    }

    if (voucherType === "SHIPPING" && addressPreviewHandlesShippingVoucher) {
      lastReapplyKeyRef.current = reapplyKey;
      return;
    }

    reapplyVoucherRef.current = true;
    setIsCouponRefreshing(true);

    const finish = () => {
      lastReapplyKeyRef.current = reapplyKey;
      reapplyVoucherRef.current = false;
      setIsCouponRefreshing(false);
    };

    const runReapply = async () => {
      if (voucherType === "SHIPPING" && shippingAddress) {
        await refreshShippingVoucherAddress(shippingAddress, userCode);
        return;
      }

      if (voucherOnCheckout) return;

      await applyPromoCode(userCode, { voucherType, shippingAddress });
    };

    void runReapply().then(finish).catch(finish);
  }, [
    isAuthenticated,
    checkout?.id,
    checkout?.voucherCode,
    applyPromoCode,
    removePromoCode,
    refreshShippingVoucherAddress,
    findCouponByCode,
    hasAddresses,
    defaultAddressSyncKey,
    selectedAddressSyncKey,
    useSelectedAddressForShippingVoucher,
    isPromoMutating,
    isShippingPreviewStale,
    addressPreviewHandlesShippingVoucher,
  ]);

  const requestApplyCoupon = useCallback(
    async (code: string, voucherType?: VoucherApplyType) => {
      const promoCode = code.trim().toUpperCase();
      if (!promoCode) {
        toast({
          title: "Enter coupon code",
          description: "Please type a valid coupon code.",
          variant: "destructive",
        });
        return;
      }

      const resolvedType = voucherType ?? findCouponByCode(promoCode)?.type;
      if (!resolvedType) {
        toast({
          title: "Invalid coupon",
          description: "This coupon code was not found.",
          variant: "destructive",
        });
        return;
      }

      // Apply free-shipping coupons only when the user has a default address set.
      if (resolvedType === "SHIPPING" && isAuthenticated) {
        if (!hasAddresses) {
          toast({
            title: "Address required",
            description: "Add a delivery address to use this free-shipping coupon.",
            variant: "destructive",
          });
          return;
        }
        if (!defaultAddress) {
          toast({
            title: "Set a default address",
            description: "Set one of your addresses as default to use free shipping.",
            variant: "destructive",
          });
          return;
        }
      }

      if (!isAuthenticated) {
        const pending: PendingCoupon = { code: promoCode, type: resolvedType };
        setPendingCoupon(pending);
        setPendingCouponState(pending);
        openLogin({ returnUrl: "/cart" });
        toast({
          title: "Login required",
          description: `${promoCode} will be applied after you sign in.`,
        });
        return;
      }

      try {
        await applyPromoCode(promoCode, {
          voucherType: resolvedType,
          shippingAddress: resolvedType === "SHIPPING" ? defaultAddress : undefined,
        });
        setUserAppliedVoucher(promoCode, resolvedType);
        clearPendingCoupon();
        setPendingCouponState(null);
        markReapplyDone(
          resolvedType === "SHIPPING" ? defaultAddress : null,
          promoCode,
        );
        toast({
          title: "Coupon applied",
          description: `${promoCode} has been applied to your cart.`,
        });
      } catch (error) {
        toast({
          title: "Coupon not applied",
          description: getPromoCodeErrorMessage(error, resolvedType),
          variant: "destructive",
        });
        throw error;
      }
    },
    [
      applyPromoCode,
      findCouponByCode,
      isAuthenticated,
      openLogin,
      toast,
      defaultAddress,
      hasAddresses,
      markReapplyDone,
    ],
  );

  const requestRemoveCoupon = useCallback(async () => {
    clearPendingCoupon();
    clearUserAppliedVoucher();
    setPendingCouponState(null);

    if (!checkoutVoucher) return;

    if (!isAuthenticated) return;

    await removePromoCode(checkoutVoucher);
    toast({ title: "Coupon removed", description: "Coupon has been removed from your cart." });
  }, [checkoutVoucher, isAuthenticated, removePromoCode, toast]);

  const clearPendingSelection = useCallback(() => {
    clearPendingCoupon();
    setPendingCouponState(null);
  }, []);

  const isCouponAppliedOnCard = useCallback(
    (code: string) =>
      appliedVoucherCode?.toUpperCase() === code.toUpperCase() ||
      pendingCoupon?.code.toUpperCase() === code.toUpperCase(),
    [appliedVoucherCode, pendingCoupon],
  );

  const isCouponPendingOnCard = useCallback(
    (code: string) =>
      !isAuthenticated && pendingCoupon?.code.toUpperCase() === code.toUpperCase(),
    [isAuthenticated, pendingCoupon],
  );

  return {
    applicableCoupons,
    featuredCoupon,
    appliedCoupon,
    appliedVoucherCode,
    userAppliedVoucherCode: userAppliedVoucher,
    pendingCoupon,
    couponDiscount,
    discountName,
    couponsLoading,
    couponsError,
    isPromoMutating,
    isCouponRefreshing,
    requestApplyCoupon,
    requestRemoveCoupon,
    clearPendingSelection,
    isCouponAppliedOnCard,
    isCouponPendingOnCard,
    findCouponByCode,
  };
}
