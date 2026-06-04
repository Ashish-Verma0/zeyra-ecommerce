import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { useAuthSession } from "@/hooks/useAuthSession";
import {
  GRAPHQL_MUTATIONS,
  GRAPHQL_QUERIES,
  WISHLIST_METADATA_KEY,
} from "@/api/apiRoutes";
import { tokenService } from "@/utils/tokenService";
import type { WishlistItem } from "@/types/wishlist";

const WISHLIST_STORAGE_KEY = "wishlist_items";

export const WISHLIST_QUERY_ROOT = "wishlist" as const;

export const wishlistQueryKey = (authenticated?: boolean) =>
  authenticated === undefined
    ? ([WISHLIST_QUERY_ROOT] as const)
    : ([WISHLIST_QUERY_ROOT, authenticated ? "user" : "guest"] as const);

const readGuestWishlist = (): WishlistItem[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as WishlistItem[]) : [];
  } catch {
    return [];
  }
};

const writeGuestWishlist = (items: WishlistItem[]): void => {
  if (typeof window === "undefined") return;
  localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items));
};

const parseWishlistFromMetadata = (
  metadata: Array<{ key: string; value: string }> | undefined,
): WishlistItem[] => {
  const entry = metadata?.find((m) => m.key === WISHLIST_METADATA_KEY);
  if (!entry?.value) return [];
  try {
    const parsed = JSON.parse(entry.value) as WishlistItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const serializeWishlist = (items: WishlistItem[]): string => JSON.stringify(items);

export const buildWishlistItemId = (
  productId: string,
  variantId: string | null,
  color: string | null,
): string => `${productId}-${variantId || "default"}-${color || "no-color"}`;

export const useWishlistQuery = () => {
  const isAuthenticated = useAuthSession();

  return useQuery({
    queryKey: wishlistQueryKey(isAuthenticated),
    queryFn: async (): Promise<WishlistItem[]> => {
      if (!tokenService.isAuthenticated()) {
        return readGuestWishlist();
      }

      const response = await axiosInstance.post("", {
        query: GRAPHQL_QUERIES.USER_PROFILE,
      });

      if (response.data?.errors?.length) {
        throw new Error(response.data.errors[0]?.message || "Failed to load wishlist");
      }

      const me = response.data?.data?.me;
      if (!me) {
        return readGuestWishlist();
      }

      return parseWishlistFromMetadata(me.metadata);
    },
    staleTime: 30_000,
    retry: 1,
  });
};

export const useWishlistUpdate = () => {
  const queryClient = useQueryClient();
  const isAuthenticated = useAuthSession();

  return useMutation({
    mutationFn: async (items: WishlistItem[]): Promise<WishlistItem[]> => {
      if (!tokenService.isAuthenticated()) {
        writeGuestWishlist(items);
        return items;
      }

      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.ACCOUNT_UPDATE,
        variables: {
          input: {
            metadata: [{ key: WISHLIST_METADATA_KEY, value: serializeWishlist(items) }],
          },
        },
      });

      if (response.data?.errors?.length) {
        throw new Error(response.data.errors[0]?.message || "Failed to update wishlist");
      }

      const data = response.data?.data?.accountUpdate;
      if (data?.errors?.length) {
        throw new Error(data.errors[0].message || "Failed to update wishlist");
      }

      return parseWishlistFromMetadata(data?.user?.metadata) || items;
    },
    onSuccess: (items) => {
      queryClient.setQueryData(wishlistQueryKey(isAuthenticated), items);
    },
  });
};

export const mergeGuestWishlistToAccount = async (
  queryClient?: QueryClient,
): Promise<WishlistItem[]> => {
  const guestItems = readGuestWishlist();
  if (!guestItems.length || !tokenService.isAuthenticated()) {
    return [];
  }

  const response = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.USER_PROFILE,
  });

  const me = response.data?.data?.me;
  const serverItems = parseWishlistFromMetadata(me?.metadata);
  const merged = [...serverItems];

  for (const item of guestItems) {
    const exists = merged.some(
      (w) =>
        w.productId === item.productId &&
        w.variantId === item.variantId &&
        w.color === item.color,
    );
    if (!exists) merged.push(item);
  }

  await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.ACCOUNT_UPDATE,
    variables: {
      input: {
        metadata: [{ key: WISHLIST_METADATA_KEY, value: serializeWishlist(merged) }],
      },
    },
  });

  localStorage.removeItem(WISHLIST_STORAGE_KEY);

  if (queryClient) {
    queryClient.setQueryData(wishlistQueryKey(true), merged);
    queryClient.removeQueries({ queryKey: wishlistQueryKey(false) });
  }

  return merged;
};
