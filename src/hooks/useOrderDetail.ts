import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_QUERIES } from "@/api/apiRoutes";
import { tokenService } from "@/utils/tokenService";
import {
  mapSaleorOrderToDetailView,
  mapSnapshotToOrderDetailView,
  type SaleorOrderNode,
} from "@/utils/orderMapper";
import {
  findOrderSnapshotByRef,
  formatOrderDisplayId,
  normalizeOrderRef,
} from "@/utils/orderSnapshot";
import type { OrderDetailView } from "@/types/order";

const ORDER_DETAIL_PAGE_SIZE = 100;

function parseOrdersError(error: unknown): string {
  if (isAxiosError(error)) {
    const gqlErrors = error.response?.data?.errors as Array<{ message?: string }> | undefined;
    if (gqlErrors?.length) return gqlErrors[0]?.message || "Failed to load order details";
    return error.message || "Failed to load order details";
  }
  if (error instanceof Error) return error.message;
  return "Failed to load order details";
}

async function fetchSaleorOrder(
  orderRef: string,
  normalizedRef: string,
): Promise<SaleorOrderNode | null> {
  if (!tokenService.isAuthenticated()) return null;

  const response = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.USER_ORDER_DETAIL,
    variables: { first: ORDER_DETAIL_PAGE_SIZE },
  });

  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "Failed to load order details");
  }

  if (!response.data?.data?.me) {
    return null;
  }

  const edges = response.data?.data?.me?.orders?.edges ?? [];
  const nodes = edges
    .map((edge: { node?: SaleorOrderNode | null }) => edge?.node)
    .filter(Boolean) as SaleorOrderNode[];

  return (
    nodes.find((node) => {
      const displayId = formatOrderDisplayId(node.number);
      return (
        node.id === normalizedRef ||
        node.id === orderRef ||
        node.number === normalizedRef ||
        node.number === orderRef ||
        displayId === orderRef ||
        displayId === formatOrderDisplayId(normalizedRef)
      );
    }) ?? null
  );
}

export const useOrderDetail = (orderRef: string | null | undefined) => {
  const normalizedRef = orderRef?.trim() ? normalizeOrderRef(orderRef) : null;

  const query = useQuery({
    queryKey: ["order-detail", normalizedRef, tokenService.isAuthenticated()],
    queryFn: async (): Promise<OrderDetailView> => {
      if (!orderRef?.trim() || !normalizedRef) {
        throw new Error("Order reference is required.");
      }

      const snapshot = findOrderSnapshotByRef(orderRef);

      try {
        const saleorOrder = await fetchSaleorOrder(orderRef, normalizedRef);
        if (saleorOrder) {
          return mapSaleorOrderToDetailView(saleorOrder, snapshot);
        }
      } catch (error) {
        if (!snapshot) {
          throw new Error(parseOrdersError(error));
        }
      }

      if (snapshot) {
        return mapSnapshotToOrderDetailView(snapshot);
      }

      throw new Error("Order not found.");
    },
    enabled: !!normalizedRef,
    staleTime: 60_000,
    retry: 1,
  });

  return {
    order: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};
