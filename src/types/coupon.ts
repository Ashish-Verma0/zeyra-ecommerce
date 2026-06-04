export type VoucherDiscountType = "FIXED" | "PERCENTAGE";
export type VoucherApplyType = "ENTIRE_ORDER" | "SPECIFIC_PRODUCT" | "SHIPPING";

export interface CouponOffer {
  id: string;
  code: string;
  name: string;
  description: string;
  discountLabel: string;
  type: VoucherApplyType;
  discountValueType: VoucherDiscountType;
  discountValue: number;
  currency: string | null;
  minOrderAmount: number | null;
  productIds: string[];
  variantIds: string[];
  categoryIds: string[];
  onlyForStaff: boolean;
  isActive: boolean;
}
