/** UI / URL sort keys — mapped to Saleor `ProductOrder` for `category.products`. */
export const PRODUCT_SORT_MODES = [
  "recommended",
  "newest",
  "featured",
  "best_sellers",
  "price_low",
  "price_high",
] as const;

export type ProductSortMode = (typeof PRODUCT_SORT_MODES)[number];

const SORT_SET = new Set<string>(PRODUCT_SORT_MODES);

export function normalizeProductSortParam(value: string | null): ProductSortMode {
  if (value && SORT_SET.has(value)) {
    return value as ProductSortMode;
  }
  return "recommended";
}

/** Saleor `ProductOrder` input — `null` = API default ordering. */
export function toSaleorProductOrder(mode: ProductSortMode | undefined): { field: string; direction: string } | null {
  const m = mode ?? "recommended";
  switch (m) {
    case "price_low":
      return { field: "MINIMAL_PRICE", direction: "ASC" };
    case "price_high":
      return { field: "MINIMAL_PRICE", direction: "DESC" };
    case "newest":
      return { field: "DATE", direction: "DESC" };
    case "featured":
    case "best_sellers":
      return { field: "PUBLICATION_DATE", direction: "DESC" };
    case "recommended":
    default:
      return null;
  }
}

export const SORT_OPTION_LABELS: Record<ProductSortMode, string> = {
  recommended: "Recommended",
  newest: "Newest",
  featured: "Featured",
  best_sellers: "Best Sellers",
  price_low: "Price: Low to High",
  price_high: "Price: High to Low",
};
