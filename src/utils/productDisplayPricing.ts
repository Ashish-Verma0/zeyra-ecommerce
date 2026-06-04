import type { ProductDetail } from "@/hooks/useProductDetail";

type Variant = ProductDetail["variants"][number];

export type ProductDisplayPricing = {
  displayPrice: { amount: number; currency: string } | null;
  compareAtPrice: { amount: number; currency: string } | null;
  discountPercent: number | null;
};

export function getProductDisplayPricing(
  product: ProductDetail | null | undefined,
  variant: Variant | null | undefined,
): ProductDisplayPricing {
  const variantGross = variant?.pricing?.price?.gross;
  const rangeStart = product?.pricing?.priceRange?.start?.gross;
  const rangeStop = product?.pricing?.priceRange?.stop?.gross;
  const onSale = product?.pricing?.onSale ?? false;

  const displayPrice = variantGross ?? rangeStart ?? null;
  if (!displayPrice) {
    return { displayPrice: null, compareAtPrice: null, discountPercent: null };
  }

  let compareAtPrice: { amount: number; currency: string } | null = null;

  if (onSale && rangeStop && rangeStop.amount > displayPrice.amount + 0.001) {
    compareAtPrice = rangeStop;
  }

  const discountPercent =
    compareAtPrice && compareAtPrice.amount > 0
      ? Math.round(
          ((compareAtPrice.amount - displayPrice.amount) / compareAtPrice.amount) * 100,
        )
      : null;

  return { displayPrice, compareAtPrice, discountPercent };
}
