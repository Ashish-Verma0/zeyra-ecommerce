import { useState } from "react";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import ConfirmIcon from "../../../assets/confirm-icon.svg";
import { useWishlist } from "@/contexts/WishlistContext";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import { isShopLoginRequiredError } from "@/utils/shopAuth";
import CartPageSkeleton from "@/components/cart/CartPageSkeleton";

const Wishlist = () => {
  const { items, isLoading, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { toast } = useToast();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await removeFromWishlist(deleteId);
    } catch {
      toast({
        title: "Error",
        description: "Could not remove item from wishlist.",
        variant: "destructive",
      });
    }
    setDeleteId(null);
  };

  const handleAddToCart = async (id: string) => {
    const item = items.find((p) => p.id === id);
    if (!item) return;

    setBusyId(id);
    try {
      await addToCart({
        productId: item.productId,
        categoryId: null,
        variantId: item.variantId,
        variantName: item.variantName,
        color: item.color,
        name: item.name,
        image: item.image,
        price: item.price,
        currency: item.currency,
        quantity: item.quantity || 1,
        sku: item.sku,
      });
      await removeFromWishlist(id);
      toast({ title: "Added to cart", description: `${item.name} moved to your cart.` });
    } catch (error) {
      if (isShopLoginRequiredError(error)) return;
      toast({
        title: "Error",
        description: "Could not add item to cart.",
        variant: "destructive",
      });
    } finally {
      setBusyId(null);
    }
  };

  const formatPrice = (value: number, currency: string) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  if (isLoading) {
    return (
      <div className="w-full bg-white px-4 sm:px-6 lg:px-8 mt-6">
        <CartPageSkeleton />
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="w-full bg-white px-4 sm:px-6 lg:px-8 mt-6">
        <div className="border border-dashed border-[#D7D7D7] rounded-[10px] px-4 py-8 text-center">
          <p className="text-sm text-[#6B6B6B]">Your wishlist is empty.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white px-4 sm:px-6 lg:px-8">
      <div className="mt-6">
        <article className="overflow-hidden rounded-[12px] border border-[#E5E7EB] shadow-sm">
          <div>
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 p-4 sm:p-6 border-b last:border-b-0"
              >
                <div className="flex flex-col lg:flex-row lg:justify-between gap-4">
                  <div className="flex flex-row gap-3">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-[80px] w-[90px] sm:h-[107px] sm:w-[120px] rounded-[8px] border object-contain bg-gray-50 shrink-0"
                      />
                    ) : (
                      <div className="h-[80px] w-[90px] sm:h-[107px] sm:w-[120px] rounded-[8px] border bg-gray-100 shrink-0" />
                    )}

                    <div className="flex-1">
                      <p className="text-[11px] sm:text-[12px] font-bold uppercase text-[#3B1550]">
                        {item.variantName || "Product"}
                      </p>

                      <p className="text-[14px] sm:text-[18px] font-bold">{item.name}</p>

                      {(item.variantName || item.color) && (
                        <div className="mt-2 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 text-[13px] sm:text-[14px] text-gray-500">
                          {item.variantName && <p>Model: {item.variantName}</p>}
                          {item.color && <p>Color: {item.color}</p>}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-3 mt-4">
                        <button
                          type="button"
                          onClick={() => setDeleteId(item.id)}
                          className="text-[13px] sm:text-[14px] underline"
                        >
                          Remove
                        </button>

                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleAddToCart(item.id)}
                          className="text-[13px] sm:text-[14px] underline disabled:opacity-50"
                        >
                          {busyId === item.id ? "Adding..." : "Add to Cart"}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex lg:flex-col justify-between lg:justify-start lg:items-end items-start">
                    <span className="text-[15px] sm:text-[16px] font-bold text-[#3B1550]">
                      {formatPrice(item.price, item.currency)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
        title="Remove this item from your Wishlist?"
        description="If you remove it now, you might miss out later. Keeping it saved makes it easy to find and purchase anytime."
        confirmText="Yes, Remove"
        cancelText="Cancel"
        imagePath={ConfirmIcon}
      />
    </div>
  );
};

export default Wishlist;
