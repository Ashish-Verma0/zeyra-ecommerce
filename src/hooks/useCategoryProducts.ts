import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_QUERIES, SALEOR_CHANNEL } from "@/api/apiRoutes";
import { resolveMediaUrl } from "@/utils/mediaUrl";
import type { ProductSortMode } from "@/utils/saleorProductSort";
import { toSaleorProductOrder } from "@/utils/saleorProductSort";

export type UseCategoryProductsOptions = {
  channel?: string;
  /** 1-based page — use with `pageSize` for server-style pagination (cursor under the hood). */
  page?: number;
  pageSize?: number;
  /** Passed to Saleor `products(sortBy: …)`; `recommended` = API default (no sort variable). */
  sort?: ProductSortMode;
};

/** When `page` / `pageSize` omitted (e.g. home carousels), fetch up to this many products in one request. */
const CAROUSEL_PRODUCTS_FIRST = 100;

/**
 * Dev-only: set `VITE_DEBUG_CATEGORY_PRODUCTS=true` in `.env.local`, restart Vite.
 * Console + Network tab: page N → N sequential `CategoryWithProducts` calls with changing `after`.
 * Products list is never built from one big `first:1000` + `.slice()` on the client.
 */
const DEBUG_CATEGORY_PRODUCTS =
  import.meta.env.DEV && import.meta.env.VITE_DEBUG_CATEGORY_PRODUCTS === "true";

function debugCategoryProducts(...args: unknown[]) {
  if (DEBUG_CATEGORY_PRODUCTS) {
    // eslint-disable-next-line no-console -- intentional dev tracing
    console.info("[useCategoryProducts]", ...args);
  }
}

interface ProductThumbnail {
  url: string;
  alt?: string;
}

interface ProductPricing {
  priceRange: {
    start: {
      gross: {
        amount: number;
        currency: string;
      };
    };
  };
}

interface ProductAttributeRow {
  attribute?: {
    id: string;
    name: string;
    slug: string;
    inputType: string;
  };
  values?: Array<{
    id: string;
    name: string;
    slug: string;
    value?: string | null;
  }>;
}

interface ProductNode {
  id: string;
  name: string;
  slug: string;
  description?: string;
  thumbnail?: ProductThumbnail;
  media?: Array<{ id: string; url: string; alt?: string }> | { edges?: Array<{ node?: { url?: string } }> };
  pricing?: ProductPricing;
  attributes?: ProductAttributeRow[];
}

function firstMediaUrl(media: ProductNode["media"]): string | undefined {
  if (!media) return undefined;
  if (Array.isArray(media)) {
    return media[0]?.url;
  }
  const edges = (media as { edges?: Array<{ node?: { url?: string } }> }).edges;
  return edges?.[0]?.node?.url;
}

const HEX_COLOR = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

function normalizeHexColor(raw: string): string {
  let s = raw.trim();
  if (!HEX_COLOR.test(s)) return s;
  if (s.length === 4) {
    const r = s[1];
    const g = s[2];
    const b = s[3];
    s = `#${r}${r}${g}${g}${b}${b}`;
  }
  return s.toUpperCase();
}

function extractColorSwatches(attributes?: ProductAttributeRow[]): string[] {
  if (!attributes?.length) return [];
  const out: string[] = [];
  for (const row of attributes) {
    const slug = row.attribute?.slug?.toLowerCase() ?? "";
    const inputType = (row.attribute?.inputType ?? "").toUpperCase();
    if ((!slug.includes("color") && !slug.includes("colour")) && inputType !== "SWATCH") continue;
    for (const v of row.values ?? []) {
      const raw = (v.value ?? "").trim();
      if (HEX_COLOR.test(raw)) {
        out.push(normalizeHexColor(raw));
      } else if (v.name?.trim()) {
        out.push(v.name.trim());
      }
    }
    if (out.length) {
      const uniq = [...new Set(out)];
      return uniq.slice(0, 12);
    }
  }
  return [];
}

export interface CategoryProduct {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  price?: number;
  currency?: string;
  colors?: string[];
}

export interface CategoryData {
  id: string;
  name: string;
  slug: string;
  description?: string;
  products: CategoryProduct[];
  totalCount: number;
}

function mapProductNode(node: ProductNode): CategoryProduct {
  const firstMedia = firstMediaUrl(node.media);
  const rawImage = (node.thumbnail?.url || firstMedia || "").trim();
  return {
    id: node.id,
    name: node.name,
    slug: node.slug,
    description: node.description,
    image: resolveMediaUrl(rawImage) || rawImage,
    price: node.pricing?.priceRange?.start?.gross?.amount,
    currency: node.pricing?.priceRange?.start?.gross?.currency,
    colors: extractColorSwatches(node.attributes),
  };
}

async function fetchCategoryProductsConnection(
  categoryId: string,
  channel: string,
  first: number,
  after: string | null,
  sortOrder: { field: string; direction: string } | null
): Promise<{
  products: CategoryProduct[];
  totalCount: number;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
}> {
  const variables: Record<string, unknown> = {
    categoryId,
    first,
    channel,
    after: after ?? null,
  };
  if (sortOrder) {
    variables.sortBy = sortOrder;
  }

  const productsResponse = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.CATEGORY_WITH_PRODUCTS,
    variables,
  });

  debugCategoryProducts("CategoryWithProducts request", {
    categoryId,
    first,
    after: variables.after ?? null,
    sortBy: variables.sortBy ?? null,
  });

  if (productsResponse.data?.errors) {
    throw new Error(productsResponse.data.errors[0]?.message || "Failed to fetch products");
  }

  const categoryData = productsResponse.data?.data?.category;

  if (!categoryData) {
    throw new Error("Category data not found");
  }

  if (categoryData.products === null) {
    throw new Error("Failed to fetch products. Please try again.");
  }

  const conn = categoryData.products;
  const edges = conn.edges ?? [];
  const products: CategoryProduct[] = edges.map((edge: { node: ProductNode }) => mapProductNode(edge.node));
  const totalCount = conn.totalCount ?? 0;
  const pageInfo = conn.pageInfo ?? { hasNextPage: false, endCursor: null };

  debugCategoryProducts("CategoryWithProducts response", {
    edgeCount: edges.length,
    totalCount,
    hasNextPage: pageInfo.hasNextPage,
    endCursor: pageInfo.endCursor ? `${String(pageInfo.endCursor).slice(0, 24)}…` : null,
    firstProduct: products[0]?.name ?? null,
    lastProduct: products[products.length - 1]?.name ?? null,
  });

  return {
    products,
    totalCount,
    pageInfo: {
      hasNextPage: Boolean(pageInfo.hasNextPage),
      endCursor: pageInfo.endCursor ?? null,
    },
  };
}

export const useCategoryProducts = (
  categorySlug: string | null,
  options?: UseCategoryProductsOptions
) => {
  const channel = options?.channel ?? SALEOR_CHANNEL;
  const page = options?.page;
  const pageSize = options?.pageSize;
  const sortMode = options?.sort ?? "recommended";
  const sortOrder = toSaleorProductOrder(sortMode);
  const usePagination =
    typeof page === "number" &&
    page >= 1 &&
    typeof pageSize === "number" &&
    pageSize >= 1;

  /** Saleor commonly caps `first` at 100 per request. */
  const safePageSize = usePagination ? Math.min(pageSize!, 100) : CAROUSEL_PRODUCTS_FIRST;

  const queryKey = usePagination
    ? (["categoryProducts", categorySlug, channel, page, safePageSize, sortMode] as const)
    : (["categoryProducts", categorySlug, channel, "carousel", CAROUSEL_PRODUCTS_FIRST, sortMode] as const);

  const { data, isLoading, isPending, isError, error } = useQuery({
    queryKey: [...queryKey],
    queryFn: async (): Promise<CategoryData | null> => {
      if (!categorySlug) {
        return null;
      }

      const categoryBySlugResponse = await axiosInstance.post("", {
        query: GRAPHQL_QUERIES.CATEGORY_BY_SLUG,
        variables: {
          slug: categorySlug,
        },
      });

      if (categoryBySlugResponse.data?.errors) {
        throw new Error(categoryBySlugResponse.data.errors[0]?.message || "Failed to fetch category");
      }

      const category = categoryBySlugResponse.data?.data?.category;

      if (!category?.id) {
        throw new Error("Category not found");
      }

      const categoryId = category.id as string;

      if (!usePagination) {
        const { products, totalCount } = await fetchCategoryProductsConnection(
          categoryId,
          channel,
          CAROUSEL_PRODUCTS_FIRST,
          null,
          sortOrder
        );

        return {
          id: category.id,
          name: category.name,
          slug: category.slug,
          description: category.description,
          products,
          totalCount,
        };
      }

      let after: string | null = null;
      let totalCount = 0;
      let lastProducts: CategoryProduct[] = [];

      for (let p = 1; p <= page!; p++) {
        const { products, totalCount: tc, pageInfo } = await fetchCategoryProductsConnection(
          categoryId,
          channel,
          safePageSize,
          after,
          sortOrder
        );
        totalCount = tc;
        lastProducts = products;
        debugCategoryProducts("pagination step done", {
          targetPage: page,
          step: p,
          batchSize: products.length,
          totalCount,
          nextAfter: pageInfo.endCursor ? "set" : "null",
        });
        after = pageInfo.endCursor;

        if (p < page! && !pageInfo.hasNextPage) {
          return {
            id: category.id,
            name: category.name,
            slug: category.slug,
            description: category.description,
            products: [],
            totalCount,
          };
        }
      }

      return {
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        products: lastProducts,
        totalCount,
      };
    },
    enabled: !!categorySlug,
    staleTime: 0,
    placeholderData: undefined,
    retry: 1,
  });

  return {
    categoryData: data,
    isLoading,
    isPending,
    isError,
    error,
  };
};
