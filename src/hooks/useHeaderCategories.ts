import { useCallback, useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_QUERIES } from "@/api/apiRoutes";
import {
  mergeCategoryPages,
  type CategoriesPageResult,
  type Category,
} from "@/lib/categories";

export const HEADER_CATEGORY_PAGE_SIZE = 14;
const SCROLL_THRESHOLD_PX = 48;

async function fetchCategoriesPage(
  after: string | null
): Promise<CategoriesPageResult> {
  const response = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.CATEGORIES_PAGE,
    variables: {
      first: HEADER_CATEGORY_PAGE_SIZE,
      after,
    },
  });

  if (response.data?.errors) {
    throw new Error(
      response.data.errors[0]?.message || "Failed to fetch categories"
    );
  }

  const connection = response.data?.data?.categories;
  const edges = connection?.edges;

  const categories: Category[] = Array.isArray(edges)
    ? edges
        .map((edge: { node: Category }) => edge.node)
        .filter((node: Category) => node?.id && node?.slug)
    : [];

  return {
    categories,
    pageInfo: {
      hasNextPage: connection?.pageInfo?.hasNextPage ?? false,
      endCursor: connection?.pageInfo?.endCursor ?? null,
    },
  };
}

export const useHeaderCategories = () => {
  const query = useInfiniteQuery({
    queryKey: ["header-categories", HEADER_CATEGORY_PAGE_SIZE],
    queryFn: ({ pageParam }) =>
      fetchCategoriesPage(pageParam as string | null),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage.pageInfo.hasNextPage ? lastPage.pageInfo.endCursor : undefined,
    staleTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const categories = useMemo(
    () => mergeCategoryPages(query.data?.pages),
    [query.data?.pages]
  );

  const loadMoreOnScroll = useCallback(
    (e: React.UIEvent<HTMLElement>) => {
      if (!query.hasNextPage || query.isFetchingNextPage) return;

      const el = e.currentTarget;
      const distanceFromBottom =
        el.scrollHeight - el.scrollTop - el.clientHeight;

      if (distanceFromBottom <= SCROLL_THRESHOLD_PX) {
        void query.fetchNextPage();
      }
    },
    [query.hasNextPage, query.isFetchingNextPage, query.fetchNextPage]
  );

  const loadMoreCategories = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      void query.fetchNextPage();
    }
  }, [query.hasNextPage, query.isFetchingNextPage, query.fetchNextPage]);

  return {
    categories,
    isLoading: query.isLoading,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: query.hasNextPage,
    error: query.error,
    loadMoreOnScroll,
    loadMoreCategories,
  };
};
