import { useQuery } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_QUERIES } from "@/api/apiRoutes";

export interface RatingDistribution {
  star: number;
  count: number;
}

export interface ProductReviewSummary {
  averageRating: number;
  reviewCount: number;
  ratingDistribution: RatingDistribution[];
}

export interface ProductReview {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  authorName: string;
  city: string | null;
  createdAt: string;
}

interface ReviewsPage {
  reviews: ProductReview[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
}

async function fetchReviewSummary(
  productId: string,
): Promise<ProductReviewSummary | null> {
  const response = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.PRODUCT_REVIEW_SUMMARY,
    variables: { productId },
  });

  if (response.data?.errors?.length) {
    const msg = response.data.errors[0]?.message ?? "Failed to load review summary";
    throw new Error(msg);
  }

  return response.data?.data?.productReviewSummary ?? null;
}

async function fetchReviewsPage(
  productId: string,
  first: number,
): Promise<ReviewsPage> {
  const response = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.PRODUCT_REVIEWS,
    variables: { productId, first, after: null },
  });

  if (response.data?.errors?.length) {
    const msg = response.data.errors[0]?.message ?? "Failed to load reviews";
    throw new Error(msg);
  }

  const connection = response.data?.data?.productReviews;
  const reviews: ProductReview[] =
    connection?.edges?.map((edge: { node: ProductReview }) => edge.node) ?? [];

  return {
    reviews,
    totalCount: connection?.totalCount ?? reviews.length,
    hasNextPage: connection?.pageInfo?.hasNextPage ?? false,
    endCursor: connection?.pageInfo?.endCursor ?? null,
  };
}

export const useProductReviews = (
  productId: string | null | undefined,
  first = 20,
) => {
  const id = productId?.trim() || null;

  const summaryQuery = useQuery({
    queryKey: ["productReviewSummary", id],
    queryFn: () => fetchReviewSummary(id!),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const reviewsQuery = useQuery({
    queryKey: ["productReviews", id, first],
    queryFn: () => fetchReviewsPage(id!, first),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  return {
    summary: summaryQuery.data ?? null,
    reviews: reviewsQuery.data?.reviews ?? [],
    totalCount: reviewsQuery.data?.totalCount ?? 0,
    isLoading: summaryQuery.isLoading || reviewsQuery.isLoading,
    isError: summaryQuery.isError || reviewsQuery.isError,
    error: summaryQuery.error ?? reviewsQuery.error,
  };
};
