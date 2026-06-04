import type { CartItem } from "@/contexts/CartContext";
import type { CouponOffer } from "@/types/coupon";

const isWithinDateRange = (startDate: string, endDate?: string | null): boolean => {
  const now = Date.now();
  const start = new Date(startDate).getTime();
  if (Number.isNaN(start) || start > now) return false;
  if (!endDate) return true;
  const end = new Date(endDate).getTime();
  return !Number.isNaN(end) && end >= now;
};

function lineSubtotal(item: CartItem): number {
  return item.price * item.quantity;
}

/** Cart lines that receive discount for this voucher type/scope. */
export function getMatchingCartItems(coupon: CouponOffer, cartItems: CartItem[]): CartItem[] {
  if (!cartItems.length) return [];

  if (coupon.type === "SHIPPING") {
    return [];
  }

  if (coupon.type === "ENTIRE_ORDER") {
    return cartItems;
  }

  if (coupon.type !== "SPECIFIC_PRODUCT") return [];

  const hasScope =
    coupon.productIds.length > 0 ||
    coupon.variantIds.length > 0 ||
    coupon.categoryIds.length > 0;

  if (!hasScope) return [];

  return cartItems.filter((item) => {
    if (coupon.productIds.includes(item.productId)) return true;
    if (item.variantId && coupon.variantIds.includes(item.variantId)) return true;
    if (item.categoryId && coupon.categoryIds.includes(item.categoryId)) return true;
    return false;
  });
}

/** Subtotal Saleor-style: eligible lines ka undiscounted total (qty × unit price). */
export function getEligibleSubtotal(coupon: CouponOffer, cartItems: CartItem[]): number {
  return getMatchingCartItems(coupon, cartItems).reduce((sum, item) => sum + lineSubtotal(item), 0);
}

/** Estimated discount preview (final amount confirmed by Saleor at checkout). */
export function estimateVoucherDiscount(
  coupon: CouponOffer,
  cartItems: CartItem[],
  shippingAmount = 0,
): number | null {
  if (coupon.type === "SHIPPING") {
    if (shippingAmount <= 0) return null;
    if (coupon.discountValueType === "PERCENTAGE") {
      return Math.round(((shippingAmount * coupon.discountValue) / 100) * 100) / 100;
    }
    return Math.min(coupon.discountValue, shippingAmount);
  }

  const base = getEligibleSubtotal(coupon, cartItems);
  if (base <= 0) return 0;

  if (coupon.discountValueType === "PERCENTAGE") {
    return Math.round(((base * coupon.discountValue) / 100) * 100) / 100;
  }

  return Math.min(coupon.discountValue, base);
}

export function isCouponApplicable(
  coupon: CouponOffer,
  cartItems: CartItem[],
  options?: { shippingVoucherReady?: boolean },
): boolean {
  if (!coupon.isActive || coupon.onlyForStaff) return false;
  if (!cartItems.length) return false;

  if (coupon.type === "SHIPPING") {
    return options?.shippingVoucherReady !== false;
  }

  if (coupon.type === "ENTIRE_ORDER") {
    const subtotal = getEligibleSubtotal(coupon, cartItems);
    if (coupon.minOrderAmount != null && subtotal < coupon.minOrderAmount) return false;
    return subtotal > 0;
  }

  if (coupon.type === "SPECIFIC_PRODUCT") {
    const matching = getMatchingCartItems(coupon, cartItems);
    if (!matching.length) return false;

    const scopedSubtotal = matching.reduce((sum, item) => sum + lineSubtotal(item), 0);
    if (coupon.minOrderAmount != null && scopedSubtotal < coupon.minOrderAmount) return false;
    return scopedSubtotal > 0;
  }

  return false;
}

export function getApplicableCoupons(
  coupons: CouponOffer[],
  cartItems: CartItem[],
  appliedCode?: string | null,
  options?: { shippingVoucherReady?: boolean },
): CouponOffer[] {
  const normalizedApplied = appliedCode?.trim().toUpperCase() ?? null;

  return coupons.filter(
    (coupon) =>
      isCouponApplicable(coupon, cartItems, options) &&
      coupon.code.toUpperCase() !== normalizedApplied,
  );
}

/** @deprecated Use getApplicableCoupons — only applicable coupons are returned. */
export function partitionCoupons(
  coupons: CouponOffer[],
  cartItems: CartItem[],
  _cartSubtotal?: number,
  appliedCode?: string | null,
) {
  const applicable = getApplicableCoupons(coupons, cartItems, appliedCode);
  return { applicable, all: applicable };
}

export function formatCouponDiscountLabel(
  discountValueType: string,
  discountValue: number,
  currency: string | null,
): string {
  if (discountValueType === "PERCENTAGE") {
    return `${discountValue}% OFF`;
  }
  const code = currency || "USD";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(discountValue);
}

export function formatCouponRequirement(
  coupon: CouponOffer,
  currency: string,
  cartItems: CartItem[] = [],
  shippingAmount = 0,
): string {
  const parts: string[] = [];
  const fmt = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);

  if (coupon.minOrderAmount != null && coupon.minOrderAmount > 0) {
    parts.push(`Min order ${fmt(coupon.minOrderAmount)}`);
  }

  if (coupon.type === "SPECIFIC_PRODUCT") {
    parts.push("Valid on matching products in your cart");
  } else if (coupon.type === "SHIPPING") {
    parts.push("Discount applies to shipping cost");
    if (coupon.discountValueType === "PERCENTAGE") {
      parts.push(`${coupon.discountValue}% off shipping`);
    }
    if (shippingAmount > 0) {
      const est = estimateVoucherDiscount(coupon, cartItems, shippingAmount);
      if (est != null && est > 0) {
        parts.push(`Estimated savings: ${fmt(est)}`);
      }
    }
    return parts.join(" · ");
  } else {
    parts.push("Valid on entire cart subtotal");
  }

  if (coupon.discountValueType === "PERCENTAGE" && cartItems.length) {
    const base = getEligibleSubtotal(coupon, cartItems);
    if (base > 0) {
      const est = estimateVoucherDiscount(coupon, cartItems, shippingAmount);
      if (est != null && est > 0) {
        parts.push(`${coupon.discountValue}% of ${fmt(base)} ≈ ${fmt(est)} off`);
      }
    }
  }

  return parts.join(" · ");
}

export { isWithinDateRange };
