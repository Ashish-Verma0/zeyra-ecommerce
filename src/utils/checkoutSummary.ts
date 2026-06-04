import type { CheckoutNode } from "@/utils/checkoutMapper";

/** Fixed platform fee shown in cart summary (USD). */
export const PLATFORM_FEE = 1;

export const ORDER_SUMMARY_STORAGE_KEY = "zeyra_order_summary";
export const LAST_ORDER_STORAGE_KEY = "zeyra_last_order";

export interface CheckoutSummary {
  currency: string;
  totalMrp: number;
  discountOnMrp: number;
  couponDiscount: number;
  tax: number;
  shipping: number;
  platformFee: number;
  checkoutTotal: number;
  netPayable: number;
  voucherCode: string | null;
  discountName: string | null;
}

export type CartCheckoutStep = "cart" | "address" | "payment" | "processing";

/** Line items subtotal (after line-level discounts, before checkout-level voucher/shipping/tax). */
export function getCheckoutLinesSubtotal(checkout: CheckoutNode | null | undefined): number {
  if (!checkout?.lines?.length) return 0;
  return checkout.lines.reduce(
    (sum, line) => sum + (line.totalPrice?.gross?.amount ?? 0),
    0,
  );
}

export interface CartDisplaySummary {
  /** Sum of line `totalPrice.gross` from Saleor checkout. */
  itemsSubtotal: number;
  totalMrp: number;
  discountOnMrp: number;
  /** Saleor automatic order promotion (e.g. "Happy black day!"), not user coupon. */
  promotionName: string | null;
  promotionDiscount: number;
  couponDiscount: number;
  tax: number;
  shipping: number;
  platformFee: number;
  netPayable: number;
  showTax: boolean;
  showShipping: boolean;
  /** Cart step: simple subtotal row when no Saleor promotion on checkout. */
  showItemsSubtotalOnly: boolean;
}

/** Order promotion from Saleor (`discountName` without user-applied voucher). */
export function getSaleorOrderPromotion(
  summary: CheckoutSummary | null,
  checkout: CheckoutNode | null | undefined,
  userAppliedVoucherCode?: string | null,
): { promotionName: string; promotionDiscount: number } | null {
  if (!summary?.discountName?.trim()) return null;
  if (isUserAppliedVoucher(summary.voucherCode, userAppliedVoucherCode)) return null;

  const linesSubtotal = getCheckoutLinesSubtotal(checkout);
  const promotionDiscount = Math.max(0, roundMoney(summary.totalMrp - linesSubtotal));
  if (promotionDiscount <= 0) return null;

  return {
    promotionName: summary.discountName.trim(),
    promotionDiscount,
  };
}

/**
 * Cart step: show item subtotal only (no stale shipping/tax from old checkout sessions).
 * Address/payment: full Saleor checkout totals.
 */
function isUserAppliedVoucher(
  voucherCode: string | null | undefined,
  userAppliedVoucherCode: string | null | undefined,
): boolean {
  if (!userAppliedVoucherCode?.trim()) return false;
  if (!voucherCode?.trim()) return true;
  return voucherCode.trim().toUpperCase() === userAppliedVoucherCode.trim().toUpperCase();
}

export function getCartDisplaySummary(
  summary: CheckoutSummary | null,
  checkout: CheckoutNode | null | undefined,
  checkoutStep: CartCheckoutStep,
  isAuthenticated: boolean,
  liveShippingAmount?: number,
  userAppliedVoucherCode?: string | null,
  isShippingStale?: boolean,
  isShippingVoucher?: boolean,
  /** Selected method list price (pre-discount) — used to cap stale coupon discounts. */
  selectedShippingMethodListPrice?: number | null,
): CartDisplaySummary | null {
  if (!summary) return null;

  const linesSubtotal = getCheckoutLinesSubtotal(checkout);
  const isAddressOrPayment = checkoutStep === "address" || checkoutStep === "payment";
  const shipping = isShippingStale
    ? 0
    : isAddressOrPayment
      ? (liveShippingAmount ?? checkout?.shippingPrice?.gross?.amount ?? 0)
      : (checkout?.shippingPrice?.gross?.amount ?? 0);
  const isCartStep = checkoutStep === "cart";

  const userAppliedCoupon = isUserAppliedVoucher(
    summary.voucherCode,
    userAppliedVoucherCode,
  );
  let couponDiscount =
    isAuthenticated && userAppliedCoupon ? summary.couponDiscount : 0;

  if (isShippingStale) {
    couponDiscount = 0;
  } else if (isShippingVoucher && isAddressOrPayment && selectedShippingMethodListPrice != null) {
    // Cap by method list price, not post-discount shipping ($0), to avoid stale discounts.
    couponDiscount = Math.min(couponDiscount, selectedShippingMethodListPrice);
  }

  const orderPromotion = getSaleorOrderPromotion(
    summary,
    checkout,
    userAppliedVoucherCode,
  );

  if (isCartStep) {
    return {
      itemsSubtotal: linesSubtotal,
      totalMrp: summary.totalMrp,
      discountOnMrp: 0,
      promotionName: orderPromotion?.promotionName ?? null,
      promotionDiscount: orderPromotion?.promotionDiscount ?? 0,
      couponDiscount,
      tax: 0,
      shipping: 0,
      platformFee: summary.platformFee,
      netPayable: linesSubtotal + summary.platformFee,
      showTax: false,
      showShipping: false,
      showItemsSubtotalOnly: !orderPromotion,
    };
  }

  const saleorCheckoutTotal = checkout?.totalPrice?.gross?.amount;
  const netPayable = isShippingStale
    ? roundMoney(Math.max(0, linesSubtotal + summary.platformFee - couponDiscount))
    : saleorCheckoutTotal != null && isAddressOrPayment
      ? roundMoney(saleorCheckoutTotal + summary.platformFee)
      : roundMoney(
          linesSubtotal + shipping + summary.tax + summary.platformFee - couponDiscount,
        );

  const displayShipping = isShippingStale ? 0 : shipping;

  return {
    itemsSubtotal: linesSubtotal,
    totalMrp: summary.totalMrp,
    discountOnMrp: userAppliedCoupon ? 0 : summary.discountOnMrp,
    promotionName: orderPromotion?.promotionName ?? null,
    promotionDiscount: orderPromotion?.promotionDiscount ?? 0,
    couponDiscount,
    tax: summary.tax,
    shipping: displayShipping,
    platformFee: summary.platformFee,
    netPayable,
    showTax: summary.tax > 0 && !isShippingStale,
    showShipping: displayShipping > 0 && !isShippingStale,
    showItemsSubtotalOnly: false,
  };
}

export function computeCheckoutSummary(
  checkout: CheckoutNode | null | undefined,
  platformFee: number = PLATFORM_FEE,
): CheckoutSummary | null {
  if (!checkout?.lines?.length) return null;

  const currency =
    checkout.totalPrice?.gross?.currency ??
    checkout.subtotalPrice?.gross?.currency ??
    checkout.lines[0]?.totalPrice?.gross?.currency ??
    checkout.lines[0]?.undiscountedTotalPrice?.currency ??
    "USD";

  const totalMrp = checkout.lines.reduce(
    (sum, line) => sum + (line.undiscountedTotalPrice?.amount ?? 0),
    0,
  );

  const linesTotal = checkout.lines.reduce(
    (sum, line) => sum + (line.totalPrice?.gross?.amount ?? 0),
    0,
  );

  const couponDiscount = checkout.discount?.amount ?? 0;
  const lineLevelDiscount = Math.max(0, totalMrp - linesTotal);
  const discountOnMrp = Math.max(0, lineLevelDiscount - couponDiscount);

  const tax =
    checkout.totalPrice?.tax?.amount ?? checkout.subtotalPrice?.tax?.amount ?? 0;

  const shipping = checkout.shippingPrice?.gross?.amount ?? 0;

  const checkoutTotal =
    checkout.totalPrice?.gross?.amount ?? checkout.subtotalPrice?.gross?.amount ?? linesTotal;

  const netPayable = checkoutTotal + platformFee;

  return {
    currency,
    totalMrp,
    discountOnMrp,
    couponDiscount,
    tax,
    shipping,
    platformFee,
    checkoutTotal,
    netPayable,
    voucherCode: checkout.voucherCode ?? null,
    discountName: checkout.discountName ?? null,
  };
}

/** Consistent breakdown for order confirmation (matches Order Total). */
export function buildOrderConfirmationSummary(
  checkout: CheckoutNode | null | undefined,
  platformFee: number = PLATFORM_FEE,
): CheckoutSummary | null {
  const base = computeCheckoutSummary(checkout, platformFee);
  if (!base) return null;

  const couponDiscount = base.couponDiscount > 0 ? base.couponDiscount : 0;
  const discountOnMrp = couponDiscount > 0 ? 0 : base.discountOnMrp;
  const linesSubtotal = getCheckoutLinesSubtotal(checkout);

  const saleorGross =
    checkout?.totalPrice?.gross?.amount ??
    linesSubtotal + base.shipping + base.tax;

  const itemsSubtotal = linesSubtotal;
  const orderTotal = roundMoney(
    itemsSubtotal + base.shipping + base.tax + platformFee,
  );

  return {
    ...base,
    discountOnMrp,
    couponDiscount,
    checkoutTotal: saleorGross,
    netPayable: orderTotal,
  };
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Display totals for order success — every line must sum to orderTotal. */
export function resolveOrderDisplayTotals(
  summary: CheckoutSummary | null,
  itemsSubtotal: number,
): {
  totalMrp: number;
  discountOnMrp: number;
  couponDiscount: number;
  shipping: number;
  tax: number;
  platformFee: number;
  orderTotal: number;
} {
  if (!summary) {
    return {
      totalMrp: 0,
      discountOnMrp: 0,
      couponDiscount: 0,
      shipping: 0,
      tax: 0,
      platformFee: PLATFORM_FEE,
      orderTotal: 0,
    };
  }

  const shipping =
    summary.shipping > 0
      ? summary.shipping
      : Math.max(0, roundMoney(summary.checkoutTotal - itemsSubtotal - summary.tax));

  const orderTotal = roundMoney(
    itemsSubtotal + shipping + summary.tax + summary.platformFee,
  );

  return {
    totalMrp: summary.totalMrp,
    discountOnMrp: summary.discountOnMrp,
    couponDiscount: summary.couponDiscount,
    shipping,
    tax: summary.tax,
    platformFee: summary.platformFee,
    orderTotal,
  };
}
