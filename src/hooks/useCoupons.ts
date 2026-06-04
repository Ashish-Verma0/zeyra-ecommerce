import { useMemo } from "react";

import { useQuery } from "@tanstack/react-query";

import axios from "axios";

import axiosInstance from "@/api/axiosInstance";

import { API_ROUTES, GRAPHQL_QUERIES, SALEOR_CHANNEL } from "@/api/apiRoutes";

import type { CartItem } from "@/contexts/CartContext";

import type { CouponOffer, VoucherApplyType, VoucherDiscountType } from "@/types/coupon";

import {

  formatCouponDiscountLabel,

  formatCouponRequirement,

  getApplicableCoupons,

  isCouponApplicable,

  isWithinDateRange,

} from "@/utils/couponEligibility";



const COUPONS_QUERY_KEY = ["saleor-coupons", SALEOR_CHANNEL] as const;



interface SaleorVoucherNode {

  id: string;

  name: string | null;

  code: string | null;

  type: VoucherApplyType;

  onlyForStaff: boolean;

  startDate: string;

  endDate?: string | null;

  discountValueType: VoucherDiscountType;

  discountValue: number;

  currency: string | null;

  minSpent?: { amount: number; currency: string } | null;

  usageLimit?: number | null;

  used: number;

  codes?: {

    edges: Array<{ node: { code: string; isActive: boolean } }>;

  } | null;

  products?: {

    edges: Array<{ node: { id: string; name: string } }>;

  } | null;

  variants?: {

    edges: Array<{ node: { id: string; product: { id: string } } }>;

  } | null;

  categories?: {

    edges: Array<{ node: { id: string; name: string } }>;

  } | null;

}



const SALEOR_APP_TOKEN = (import.meta.env.VITE_SALEOR_APP_TOKEN as string | undefined)?.trim();



async function postGraphql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {

  const client = SALEOR_APP_TOKEN

    ? axios.create({

        baseURL: API_ROUTES.GRAPHQL,

        headers: {

          "Content-Type": "application/json",

          Authorization: `Bearer ${SALEOR_APP_TOKEN}`,

        },

      })

    : axiosInstance;



  const response = await client.post("", { query, variables });



  if (response.data?.errors?.length) {

    throw new Error(response.data.errors[0]?.message || "Failed to load coupons");

  }



  return response.data?.data as T;

}



function flattenVoucherToOffers(voucher: SaleorVoucherNode): CouponOffer[] {

  const currency = voucher.currency ?? voucher.minSpent?.currency ?? null;

  const discountLabel = formatCouponDiscountLabel(

    voucher.discountValueType,

    voucher.discountValue,

    currency,

  );



  const productIds = voucher.products?.edges?.map((e) => e.node.id) ?? [];

  const variantIds = voucher.variants?.edges?.map((e) => e.node.id) ?? [];

  const categoryIds = voucher.categories?.edges?.map((e) => e.node.id) ?? [];



  const usageAvailable =

    voucher.usageLimit == null || voucher.usageLimit > voucher.used;



  const base = {

    id: voucher.id,

    name: voucher.name || voucher.code || "Coupon",

    description: "",

    discountLabel,

    type: voucher.type,

    discountValueType: voucher.discountValueType,

    discountValue: voucher.discountValue,

    currency,

    minOrderAmount: voucher.minSpent?.amount ?? null,

    productIds,

    variantIds,

    categoryIds,

    onlyForStaff: voucher.onlyForStaff,

    isActive:

      usageAvailable &&

      isWithinDateRange(voucher.startDate, voucher.endDate) &&

      !voucher.onlyForStaff,

  };



  const codeNodes = voucher.codes?.edges?.map((e) => e.node).filter((c) => c.isActive) ?? [];



  if (codeNodes.length) {

    return codeNodes.map((entry) => ({

      ...base,

      code: entry.code,

    }));

  }



  if (voucher.code) {

    return [{ ...base, code: voucher.code }];

  }



  return [];

}



function mapVouchersResponse(data: {

  vouchers?: { edges: Array<{ node: SaleorVoucherNode }> };

}): CouponOffer[] {

  const offers =

    data.vouchers?.edges?.flatMap((edge) => flattenVoucherToOffers(edge.node)) ?? [];



  const unique = new Map<string, CouponOffer>();

  for (const offer of offers) {

    const key = offer.code.toUpperCase();

    if (!unique.has(key)) unique.set(key, offer);

  }



  return Array.from(unique.values());

}



function enrichCouponDescriptions(
  coupons: CouponOffer[],
  cartItems: CartItem[],
  shippingAmount: number,
): CouponOffer[] {
  const currency = cartItems[0]?.currency || "USD";
  return coupons.map((coupon) => ({
    ...coupon,
    description: formatCouponRequirement(coupon, currency, cartItems, shippingAmount),
  }));
}

export const useCoupons = (
  cartItems: CartItem[],
  appliedCode?: string | null,
  options?: { shippingVoucherReady?: boolean; shippingAmount?: number },
) => {
  const shippingAmount = options?.shippingAmount ?? 0;
  const shippingVoucherReady = options?.shippingVoucherReady ?? true;

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: COUPONS_QUERY_KEY,
    queryFn: async () => {
      const result = await postGraphql<{ vouchers: { edges: Array<{ node: SaleorVoucherNode }> } }>(
        GRAPHQL_QUERIES.VOUCHERS,
        { channel: SALEOR_CHANNEL, first: 50 },
      );
      return mapVouchersResponse(result);
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const allFromApi = data ?? [];

  const applicableCoupons = useMemo(() => {
    const applicable = getApplicableCoupons(allFromApi, cartItems, appliedCode, {
      shippingVoucherReady,
    });
    return enrichCouponDescriptions(applicable, cartItems, shippingAmount);
  }, [allFromApi, cartItems, appliedCode, shippingVoucherReady, shippingAmount]);

  const featuredCoupon = useMemo(() => {
    if (appliedCode) {
      const applied = allFromApi.find(
        (c) => c.code.toUpperCase() === appliedCode.toUpperCase(),
      );
      if (applied) {
        return enrichCouponDescriptions([applied], cartItems, shippingAmount)[0];
      }
      return null;
    }
    return applicableCoupons[0] ?? null;
  }, [allFromApi, applicableCoupons, appliedCode, cartItems, shippingAmount]);

  const findCouponByCode = (code: string) =>
    allFromApi.find((c) => c.code.toUpperCase() === code.trim().toUpperCase()) ?? null;

  return {
    applicableCoupons,
    featuredCoupon,
    findCouponByCode,
    isLoading: isLoading || isFetching,
    error: error instanceof Error ? error.message : null,
    refetch,
    isCouponApplicable: (coupon: CouponOffer) =>
      isCouponApplicable(coupon, cartItems, { shippingVoucherReady }),
  };
};

