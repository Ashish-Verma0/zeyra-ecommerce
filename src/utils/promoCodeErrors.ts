export function getPromoCodeErrorMessage(error: unknown, voucherType?: string): string {
  const raw = error instanceof Error ? error.message : "This coupon cannot be used on your cart.";
  const lower = raw.toLowerCase();

  if (lower.includes("not applicable") || lower.includes("voucher_not_applicable")) {
    if (voucherType === "SHIPPING") {
      return "This shipping coupon could not be applied. Make sure your cart has shippable items and try again.";
    }
    return "This coupon does not apply to the products or order total in your cart.";
  }

  if (lower.includes("shipping method") || lower.includes("delivery")) {
    return "This shipping coupon requires a delivery method. Please try again or complete checkout.";
  }

  if (lower.includes("already used") || lower.includes("usage limit")) {
    return "This coupon has reached its usage limit.";
  }

  if (lower.includes("expired") || lower.includes("not active")) {
    return "This coupon is no longer active.";
  }

  return raw;
}
