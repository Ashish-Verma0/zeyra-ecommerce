import type { VoucherApplyType } from "@/types/coupon";

export type PendingCoupon = {
  code: string;
  type: VoucherApplyType;
};

const PENDING_COUPON_KEY = "zeyra_pending_coupon";
const USER_APPLIED_VOUCHER_KEY = "zeyra_user_applied_voucher";
const USER_APPLIED_VOUCHER_TYPE_KEY = "zeyra_user_applied_voucher_type";

export function getPendingCoupon(): PendingCoupon | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PENDING_COUPON_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingCoupon;
    if (!parsed?.code?.trim() || !parsed?.type) return null;
    return { code: parsed.code.trim().toUpperCase(), type: parsed.type };
  } catch {
    return null;
  }
}

export function setPendingCoupon(coupon: PendingCoupon): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(
    PENDING_COUPON_KEY,
    JSON.stringify({
      code: coupon.code.trim().toUpperCase(),
      type: coupon.type,
    }),
  );
}

export function clearPendingCoupon(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(PENDING_COUPON_KEY);
}

/** Coupon user explicitly applied via Apply (not Saleor auto / stale checkout). */
export function getUserAppliedVoucher(): string | null {
  if (typeof window === "undefined") return null;
  const code = sessionStorage.getItem(USER_APPLIED_VOUCHER_KEY)?.trim();
  return code ? code.toUpperCase() : null;
}

export function setUserAppliedVoucher(code: string, type?: VoucherApplyType): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(USER_APPLIED_VOUCHER_KEY, code.trim().toUpperCase());
  if (type) {
    sessionStorage.setItem(USER_APPLIED_VOUCHER_TYPE_KEY, type);
  }
}

export function getUserAppliedVoucherType(): VoucherApplyType | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(USER_APPLIED_VOUCHER_TYPE_KEY);
  if (raw === "SHIPPING" || raw === "ENTIRE_ORDER" || raw === "SPECIFIC_PRODUCT") {
    return raw;
  }
  return null;
}

export function clearUserAppliedVoucher(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(USER_APPLIED_VOUCHER_KEY);
  sessionStorage.removeItem(USER_APPLIED_VOUCHER_TYPE_KEY);
}
