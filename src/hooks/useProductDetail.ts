import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_QUERIES } from "@/api/apiRoutes";
import { isSaleorGlobalId } from "@/utils/saleorId";

interface PriceData {
  amount: number;
  currency: string;
}

interface PriceRange {
  start: {
    gross: PriceData;
  };
  stop: {
    gross: PriceData;
  };
}

interface ProductPricing {
  priceRange: PriceRange;
  onSale: boolean;
}

interface VariantAttribute {
  attribute: {
    id: string;
    name: string;
    slug: string;
    inputType: string;
  };
  values: Array<{
    id: string;
    name: string;
    slug: string;
    value?: string | null;
    reference?: string | null;
  }>;
}

interface VariantPricing {
  price: {
    gross: PriceData;
  } | null;
}

interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  pricing: VariantPricing | null;
  attributes: VariantAttribute[];
}

interface ProductMedia {
  id: string;
  url: string;
  alt: string | null;
}

interface ProductAttributeValue {
  id: string;
  name: string;
  slug: string;
  value?: string | null;
}

interface ProductAttribute {
  attribute: {
    id: string;
    name: string;
    slug: string;
    inputType: string;
  };
  values: ProductAttributeValue[];
}

interface ProductMetadata {
  key: string;
  value: string;
}

interface ProductThumbnail {
  url: string;
  alt: string | null;
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  rating?: number | null;
  reviewsCount?: string | null;
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
  productType: {
    id: string;
    name: string;
    slug: string;
  } | null;
  pricing: ProductPricing | null;
  variants: ProductVariant[];
  media: ProductMedia[];
  thumbnail: ProductThumbnail | null;
  attributes: ProductAttribute[];
  metadata: ProductMetadata[];
}

async function fetchProductDetail(
  identifier: string,
  channel: string,
): Promise<ProductDetail | null> {
  const byGlobalId = isSaleorGlobalId(identifier);
  const response = await axiosInstance.post("", {
    query: byGlobalId
      ? GRAPHQL_QUERIES.PRODUCT_DETAIL
      : GRAPHQL_QUERIES.PRODUCT_DETAIL_BY_SLUG,
    variables: byGlobalId
      ? { id: identifier, channel }
      : { slug: identifier, channel },
  });

  if (response.data?.errors) {
    throw new Error(response.data.errors[0]?.message || "Failed to fetch product");
  }

  const product = response.data?.data?.product;
  if (!product) {
    throw new Error("Product not found");
  }

  return product;
}

/** Load product by Saleor global ID or URL slug. */
export const useProductDetail = (
  identifier: string | null | undefined,
  channel: string = "default-channel",
) => {
  const key = identifier?.trim() || null;

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["productDetail", key, channel],
    queryFn: () => fetchProductDetail(key!, channel),
    enabled: !!key,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  return {
    product: data,
    isLoading,
    isError,
    error,
  };
};
