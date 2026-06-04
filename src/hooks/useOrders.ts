import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_QUERIES } from "@/api/apiRoutes";
import { mapSaleorOrderToListView, type SaleorOrderNode } from "@/utils/orderMapper";
import type { OrderListView } from "@/types/order";
import { tokenService } from "@/utils/tokenService";

function parseOrdersError(error: unknown): string {
  if (isAxiosError(error)) {
    const gqlErrors = error.response?.data?.errors as Array<{ message?: string }> | undefined;
    if (gqlErrors?.length) return gqlErrors[0]?.message || "Failed to load orders";
    return error.message || "Failed to load orders";
  }
  if (error instanceof Error) return error.message;
  return "Failed to load orders";
}

export const ordersQueryKey = ["user-orders"] as const;

const ORDERS_PAGE_SIZE = 20;

export const useOrders = () => {
  const isAuthenticated = tokenService.isAuthenticated();

  const query = useQuery({
    queryKey: ordersQueryKey,
    queryFn: async (): Promise<OrderListView[]> => {
      try {
        const response = await axiosInstance.post("", {
          query: GRAPHQL_QUERIES.USER_ORDERS,
          variables: { first: ORDERS_PAGE_SIZE },
        });

        if (response.data?.errors?.length) {
          throw new Error(response.data.errors[0]?.message || "Failed to load orders");
        }

        if (!response.data?.data?.me) {
          throw new Error("Please sign in to view your orders.");
        }

        const edges = response.data?.data?.me?.orders?.edges ?? [];
        return edges
          .map((edge: { node: SaleorOrderNode }) => edge?.node)
          .filter(Boolean)
          .map((node: SaleorOrderNode) => mapSaleorOrderToListView(node));
      } catch (error) {
        throw new Error(parseOrdersError(error));
      }
    },
    enabled: isAuthenticated,
    staleTime: 60_000,
    retry: 1,
  });

  return {
    orders: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
