import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  buildWishlistItemId,
  mergeGuestWishlistToAccount,
  WISHLIST_QUERY_ROOT,
  useWishlistQuery,
  useWishlistUpdate,
} from "@/hooks/useWishlist";

export type { WishlistItem } from "@/types/wishlist";
import type { WishlistItem } from "@/types/wishlist";

interface WishlistContextType {
  items: WishlistItem[];
  isLoading: boolean;
  isUpdating: boolean;
  addToWishlist: (item: Omit<WishlistItem, "id">) => Promise<void>;
  removeFromWishlist: (id: string) => Promise<void>;
  isInWishlist: (productId: string, variantId: string | null, color: string | null) => boolean;
  getTotalItems: () => number;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { data: items = [], isLoading, isFetching } = useWishlistQuery();
  const updateWishlist = useWishlistUpdate();

  const guestMergedRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated) {
      guestMergedRef.current = false;
      return;
    }
    if (guestMergedRef.current) return;
    guestMergedRef.current = true;
    void mergeGuestWishlistToAccount(queryClient)
      .then(() =>
        queryClient.invalidateQueries({ queryKey: [WISHLIST_QUERY_ROOT] }),
      )
      .catch(() => {
        guestMergedRef.current = false;
      });
  }, [isAuthenticated, queryClient]);

  const persistItems = useCallback(
    async (nextItems: WishlistItem[]) => {
      await updateWishlist.mutateAsync(nextItems);
    },
    [updateWishlist],
  );

  const addToWishlist = useCallback(
    async (item: Omit<WishlistItem, "id">) => {
      const id = buildWishlistItemId(item.productId, item.variantId, item.color);
      const exists = items.some((w) => w.id === id);
      if (exists) return;

      const nextItem: WishlistItem = { ...item, id, quantity: item.quantity || 1 };
      await persistItems([...items, nextItem]);
      toast({
        title: "Saved",
        description: isAuthenticated
          ? "Item added to your wishlist."
          : "Item saved. Sign in later to sync across devices.",
      });
    },
    [isAuthenticated, items, persistItems, toast],
  );

  const removeFromWishlist = useCallback(
    async (id: string) => {
      await persistItems(items.filter((w) => w.id !== id));
    },
    [items, persistItems],
  );

  const isInWishlist = useCallback(
    (productId: string, variantId: string | null, color: string | null) => {
      const id = buildWishlistItemId(productId, variantId, color);
      return items.some((w) => w.id === id);
    },
    [items],
  );

  const getTotalItems = useCallback(() => items.length, [items]);

  const value = useMemo(
    () => ({
      items,
      isLoading: isLoading || isFetching,
      isUpdating: updateWishlist.isPending,
      addToWishlist,
      removeFromWishlist,
      isInWishlist,
      getTotalItems,
    }),
    [
      items,
      isLoading,
      isFetching,
      updateWishlist.isPending,
      addToWishlist,
      removeFromWishlist,
      isInWishlist,
      getTotalItems,
    ],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error("useWishlist must be used within a WishlistProvider");
  }
  return context;
};
