import { Check, Eye, Heart, ShoppingBag, Star, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useState, useMemo, useEffect } from "react";
import type { MouseEvent } from "react";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useProductDetail } from "@/hooks/useProductDetail";
import { useToast } from "@/hooks/use-toast";
import { GRAPHQL_QUERIES, SALEOR_CHANNEL } from "@/api/apiRoutes";
import axiosInstance from "@/api/axiosInstance";
import { buildWishlistItemId } from "@/hooks/useWishlist";
import { isShopLoginRequiredError } from "@/utils/shopAuth";
import { resolveMediaUrl } from "@/utils/mediaUrl";
import {
  buildQuickViewMatrix,
  findVariant,
  secondaryOptionsForColor,
} from "@/utils/quickViewVariantMatrix";

interface Product {
  id: number | string;
  slug?: string;
  image: string;
  name: string;
  price: number;
  originalPrice?: number;
  rating: number;
  discount?: number;
  colors?: string[];
}

interface ProductListCardProps {
  product: Product;
  variant: "grid" | "list";
}

const ProductListCard = ({ product, variant }: ProductListCardProps) => {
  const { id, slug, image, name, price, originalPrice, rating, discount } = product;
  const productId = typeof id === "string" ? id : id.toString();
  const detailPath = slug?.trim() || productId;
  const navigate = useNavigate();
  const [showActions, setShowActions] = useState(false);
  const [isQuickOpen, setIsQuickOpen] = useState(false);
  const [selectedColorId, setSelectedColorId] = useState<string>("");
  const [selectedSecondaryId, setSelectedSecondaryId] = useState<string>("");
  const [selectedOneDimId, setSelectedOneDimId] = useState<string>("");
  const [selectedVariantOnlyId, setSelectedVariantOnlyId] = useState<string>("");
  const { addToCart, isMutating: cartMutating } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist, isUpdating: wishlistUpdating } =
    useWishlist();
  const { toast } = useToast();
  const [wishlistBusy, setWishlistBusy] = useState(false);

  const { product: detail, isLoading: detailLoading, isError: detailError, error: detailQueryError } =
    useProductDetail(isQuickOpen ? productId : null, SALEOR_CHANNEL);

  const matrix = useMemo(() => buildQuickViewMatrix(detail ?? null), [detail]);

  const secondaryList = useMemo(() => {
    if (matrix?.kind !== "two_dim" || !selectedColorId) return [];
    return secondaryOptionsForColor(
      matrix.variants,
      matrix.colorSlug,
      selectedColorId,
      matrix.secondarySlug
    );
  }, [matrix, selectedColorId]);

  const resolvedVariant = useMemo(() => {
    if (!detail?.variants?.length) return null;
    if (matrix?.kind === "two_dim" && selectedColorId && selectedSecondaryId) {
      return findVariant(
        detail.variants,
        matrix.colorSlug,
        selectedColorId,
        matrix.secondarySlug,
        selectedSecondaryId
      );
    }
    if (matrix?.kind === "one_dim" && selectedOneDimId) {
      return findVariant(detail.variants, matrix.dimSlug, selectedOneDimId, null, null);
    }
    if (matrix?.kind === "variants_only" && selectedVariantOnlyId) {
      return detail.variants.find((v) => v.id === selectedVariantOnlyId) ?? null;
    }
    return null;
  }, [detail, matrix, selectedColorId, selectedSecondaryId, selectedOneDimId, selectedVariantOnlyId]);

  useEffect(() => {
    if (!isQuickOpen) return;
    if (!matrix || matrix.kind === "empty") return;
    if (matrix.kind === "two_dim") {
      const c0 = matrix.colorOptions[0]?.id ?? "";
      setSelectedColorId(c0);
      const secs = secondaryOptionsForColor(
        matrix.variants,
        matrix.colorSlug,
        c0,
        matrix.secondarySlug
      );
      setSelectedSecondaryId(secs[0]?.id ?? "");
    } else if (matrix.kind === "one_dim") {
      setSelectedOneDimId(matrix.options[0]?.id ?? "");
    } else if (matrix.kind === "variants_only") {
      setSelectedVariantOnlyId(matrix.chips[0]?.id ?? "");
    }
  }, [isQuickOpen, matrix, detail?.id]);

  useEffect(() => {
    if (matrix?.kind !== "two_dim" || !selectedColorId) return;
    if (!secondaryList.some((s) => s.id === selectedSecondaryId)) {
      setSelectedSecondaryId(secondaryList[0]?.id ?? "");
    }
  }, [matrix, selectedColorId, secondaryList, selectedSecondaryId]);

  const modalPrice = resolvedVariant?.pricing?.price?.gross?.amount ?? price;
  const modalCurrency =
    resolvedVariant?.pricing?.price?.gross?.currency ??
    detail?.pricing?.priceRange?.start?.gross?.currency ??
    "USD";
  const modalImage =
    (detail?.thumbnail?.url && resolveMediaUrl(detail.thumbnail.url)) ||
    (detail?.media?.[0]?.url && resolveMediaUrl(detail.media[0].url)) ||
    image;

  const selectedColorLabel = useMemo(() => {
    if (matrix?.kind === "two_dim") {
      return matrix.colorOptions.find((c) => c.id === selectedColorId)?.name ?? "—";
    }
    if (matrix?.kind === "one_dim") {
      return matrix.options.find((o) => o.id === selectedOneDimId)?.name ?? "—";
    }
    return "—";
  }, [matrix, selectedColorId, selectedOneDimId]);

  const selectedSecondaryLabel = useMemo(() => {
    if (matrix?.kind !== "two_dim") return "";
    return secondaryList.find((s) => s.id === selectedSecondaryId)?.name ?? "—";
  }, [matrix, secondaryList, selectedSecondaryId]);

  const handleOpenQuick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsQuickOpen(true);
  };

  const handleViewProduct = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    navigate(`/product/${encodeURIComponent(detailPath)}`);
  };

  const handleAddToCart = async () => {
    const variantId = resolvedVariant?.id ?? null;
    const variantName = resolvedVariant?.name ?? null;
    const colorLabel =
      matrix?.kind === "two_dim"
        ? selectedColorLabel
        : matrix?.kind === "one_dim"
          ? selectedColorLabel
          : null;

    if (!variantId) return;

    try {
      await addToCart({
        productId,
        categoryId: detail?.category?.id ?? null,
        variantId,
        variantName,
        color: colorLabel,
        name: detail?.name ?? name,
        image: typeof modalImage === "string" ? modalImage : image,
        price: modalPrice,
        currency: modalCurrency,
        quantity: 1,
        sku: resolvedVariant?.sku,
      });
      setIsQuickOpen(false);
      toast({
        title: "Added to cart",
        description: `${detail?.name ?? name} has been added to your cart.`,
        duration: 4000,
      });
    } catch (error) {
      if (isShopLoginRequiredError(error)) return;
      toast({
        title: "Could not add to cart",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleWishlistToggle = async (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    setWishlistBusy(true);
    try {
      let variant = resolvedVariant;
      let productDetail = detail;

      if (!productDetail) {
        const response = await axiosInstance.post("", {
          query: GRAPHQL_QUERIES.PRODUCT_DETAIL,
          variables: { id: productId, channel: SALEOR_CHANNEL },
        });
        productDetail = response.data?.data?.product;
        variant = productDetail?.variants?.[0] ?? null;
      }

      if (!variant?.id) {
        toast({
          title: "Select options",
          description: "Open quick view and choose a variant first.",
          variant: "destructive",
        });
        return;
      }

      const colorLabel = null;
      const wishlistId = buildWishlistItemId(productId, variant.id, colorLabel);

      if (isInWishlist(productId, variant.id, colorLabel)) {
        await removeFromWishlist(wishlistId);
        toast({ title: "Removed", description: "Item removed from wishlist." });
        return;
      }

      const itemPrice = variant.pricing?.price?.gross?.amount ?? price;
      const currency = variant.pricing?.price?.gross?.currency ?? "USD";

      await addToWishlist({
        productId,
        variantId: variant.id,
        variantName: variant.name,
        color: colorLabel,
        name: productDetail?.name ?? name,
        image: productDetail?.thumbnail?.url ?? image,
        price: itemPrice,
        currency,
        quantity: 1,
        sku: variant.sku,
      });
      toast({ title: "Saved", description: "Item added to your wishlist." });
    } catch (error) {
      if (isShopLoginRequiredError(error)) return;
      toast({
        title: "Error",
        description: "Could not update wishlist.",
        variant: "destructive",
      });
    } finally {
      setWishlistBusy(false);
    }
  };

  const handleBuyNow = () => {
    setIsQuickOpen(false);
    navigate(`/product/${encodeURIComponent(detailPath)}`);
  };

  if (variant === "list") {
    return (
      <Link
        to={`/product/${encodeURIComponent(detailPath)}`}
        className="flex flex-col sm:flex-row gap-4 p-4 bg-white rounded-2xl border border-border hover:shadow-card-hover transition cursor-pointer"
      >
        <div className="relative w-full sm:w-32 h-48 sm:h-32 rounded-xl bg-[#F6F6F6] flex items-center justify-center">
          {discount && (
            <span className="absolute top-2 left-2 text-white text-xs font-semibold px-3 py-1 rounded-full bg-[#6B2A8C]">
              Save {discount}%
            </span>
          )}
          <img src={image} alt={name} className="max-h-[85%] object-contain" />
        </div>

        <div className="flex-1 flex flex-col justify-center">
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#111] w-fit mb-2">
            <Star className="w-4 h-4 fill-[#3B1550] text-[#3B1550]" />
            <span className="text-sm font-bold text-[#3B1550]">{rating.toFixed(1)}</span>
          </div>

          <h3 className="text-sm text-foreground mb-2 leading-snug">{name}</h3>

          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-foreground">${price.toFixed(2)}</span>
            {originalPrice && (
              <span className="text-sm line-through text-muted-foreground">${originalPrice.toFixed(2)}</span>
            )}
          </div>
        </div>
      </Link>
    );
  }

  return (
    <>
      <Link
        to={`/product/${encodeURIComponent(detailPath)}`}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
        onFocus={() => setShowActions(true)}
        onBlur={() => setShowActions(false)}
        onClick={() => setShowActions((prev) => !prev)}
        className="group block w-full max-w-full sm:max-w-[335px] bg-white rounded-2xl border border-transparent overflow-hidden shadow-[0px_1px_3px_0px_rgba(0,0,0,0.15)] transition-all duration-200 hover:border-[#3B1550] hover:shadow-[0px_4px_14px_0px_rgba(0,0,0,0.18)]"
      >
        <div className="relative w-full h-[220px] sm:h-[335px] bg-white flex items-center justify-center p-3">
          {discount && (
            <span className="absolute top-2 left-2 text-white text-[8px] font-semibold px-1.5 py-1 rounded-[4px] bg-[#4B1668]">
              Save {discount}%
            </span>
          )}

          <img src={image} alt={name} className="w-full h-full object-contain object-center" />

          <div
            className={`absolute left-1/2 -translate-x-1/2 bottom-3 sm:bottom-4 h-auto flex items-center justify-center gap-2 transition-all duration-200 ${
              showActions ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0 translate-y-2"
            }`}
          >
            <button
              type="button"
              disabled={wishlistBusy || wishlistUpdating}
              onClick={(event) => void handleWishlistToggle(event)}
              className="w-10 h-10 sm:w-[60px] sm:h-[60px] rounded-full bg-white border border-[#E9E9E9] shadow-[0_6px_12px_rgba(0,0,0,0.12)] flex items-center justify-center text-[#3B1550] disabled:opacity-50"
              aria-label="Add to wishlist"
            >
              <Heart className="w-4 h-4 sm:w-6 sm:h-6" />
            </button>
            <button
              type="button"
              onClick={handleOpenQuick}
              className="w-10 h-10 sm:w-[60px] sm:h-[60px] rounded-full bg-white border border-[#E9E9E9] shadow-[0_6px_12px_rgba(0,0,0,0.12)] flex items-center justify-center text-[#3B1550]"
              aria-label="Quick view and add to cart"
            >
              <ShoppingBag className="w-4 h-4 sm:w-6 sm:h-6" />
            </button>
            <button
              type="button"
              onClick={handleViewProduct}
              className="w-10 h-10 sm:w-[60px] sm:h-[60px] rounded-full bg-white border border-[#E9E9E9] shadow-[0_6px_12px_rgba(0,0,0,0.12)] flex items-center justify-center text-[#3B1550]"
              aria-label="View product details"
            >
              <Eye className="w-4 h-4 sm:w-6 sm:h-6" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 min-h-[155px] flex flex-col justify-between gap-3 border-t border-[#E7E7E7]">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1 px-2 py-[3px] rounded-[8px] border border-[#3B1550] bg-white">
              <Star className="w-2.5 h-2.5 fill-[#3B1550] text-[#3B1550]" />
              <span
                className="text-[9px] font-semibold leading-none text-[#3B1550]"
                style={{
                  fontFamily: "Helvetica, system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
                }}
              >
                {rating.toFixed(1)}
              </span>
            </div>

            <h3 className="text-[14px] sm:text-[18px] font-normal text-[#111111] leading-[1.2] line-clamp-2">
              {name}
            </h3>
          </div>

          <div className="flex items-end gap-2 flex-wrap">
            <span className="text-[22px] sm:text-[24px] font-bold leading-none text-[#3B1550]">
              ${price.toFixed(2)}
            </span>
            {originalPrice && (
              <span className="text-[13px] sm:text-[20px] text-[#929292] line-through leading-none">
                ${originalPrice.toFixed(2)}
              </span>
            )}
          </div>
        </div>
      </Link>

      {isQuickOpen && (
        <div
          className="fixed inset-0 z-[100] bg-black/55 flex items-center justify-center px-4"
          onClick={() => setIsQuickOpen(false)}
        >
          <div
            className="w-full max-w-[620px] max-h-[90vh] overflow-y-auto rounded-[16px] bg-[#F7F7F7] border border-[#DADADA] shadow-[0_18px_48px_rgba(0,0,0,0.25)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="p-4 flex items-start justify-between gap-4 border-b border-[#DFDFDF]">
              <div className="w-[82px] h-[82px] rounded-[12px] border border-[#D8D8D8] bg-white overflow-hidden flex items-center justify-center">
                <img
                  src={detailLoading ? image : modalImage}
                  alt={name}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="flex-1 pt-1">
                <div className="inline-flex items-center gap-1 px-2 py-[2px] rounded-[8px] border border-[#C9B8D4] bg-[#ECE6F1] mb-1.5">
                  <Star className="w-3 h-3 fill-[#4B1668] text-[#4B1668]" />
                  <span className="text-[13px] font-semibold leading-none text-[#4B1668]">
                    {rating.toFixed(1)}
                  </span>
                </div>
                <p className="text-[14px] leading-[1.22] text-[#1D1D1D] line-clamp-2">
                  {detail?.name ?? name}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[24px] font-bold leading-none text-[#4B1668]">
                    {modalCurrency === "USD" ? "$" : `${modalCurrency} `}
                    {modalPrice.toFixed(2)}
                  </span>
                  {originalPrice && (
                    <span className="text-[18px] leading-none text-[#9B9B9B] line-through">
                      ${originalPrice.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsQuickOpen(false)}
                className="w-9 h-9 rounded-full border border-[#D6D6D6] bg-[#F2F2F2] flex items-center justify-center text-[#1F1F1F]"
                aria-label="Close popup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-3 border-b border-[#DFDFDF]">
              {detailLoading && (
                <p className="text-[13px] text-[#555]">Loading options from catalog…</p>
              )}
              {detailError && (
                <p className="text-[13px] text-red-700">
                  {detailQueryError instanceof Error ? detailQueryError.message : "Could not load product."}
                </p>
              )}
              {!detailLoading && !detailError && matrix?.kind === "empty" && (
                <p className="text-[13px] text-[#555]">No variants for this product.</p>
              )}

              {!detailLoading && !detailError && matrix?.kind === "two_dim" && (
                <>
                  <p className="text-[14px] text-[#222] mb-2.5 leading-none">
                    {matrix.colorLabel}: <span className="font-semibold">{selectedColorLabel}</span>
                  </p>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {matrix.colorOptions.map((opt) => {
                      const fill = opt.swatchHex ?? "#E8E8E8";
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedColorId(opt.id)}
                          className={`w-[38px] h-[38px] rounded-[10px] border-2 flex items-center justify-center overflow-hidden ${
                            selectedColorId === opt.id ? "border-[#3B1550]" : "border-[#CFCFCF]"
                          }`}
                          style={{ backgroundColor: fill }}
                          aria-label={`Select ${opt.name}`}
                          title={opt.name}
                        >
                          {opt.swatchHex ? (
                            selectedColorId === opt.id ? (
                              <Check className="w-4 h-4 text-white drop-shadow-md" />
                            ) : null
                          ) : selectedColorId === opt.id ? (
                            <Check className="w-4 h-4 text-[#3B1550]" />
                          ) : (
                            <span className="text-[10px] font-semibold text-[#333]">{opt.name.slice(0, 2)}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <p className="text-[14px] text-[#222] mt-4 mb-2 leading-none">
                    {matrix.secondaryLabel}: <span className="font-semibold">{selectedSecondaryLabel}</span>
                  </p>
                  <div className="flex items-center gap-3 flex-wrap">
                    {secondaryList.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedSecondaryId(opt.id)}
                        className={`px-4 h-[34px] rounded-[10px] border text-[13px] leading-none ${
                          selectedSecondaryId === opt.id
                            ? "border-[#3B1550] text-[#3B1550] bg-[#EFE8F4] font-semibold"
                            : "border-[#D6D6D6] text-[#3A3A3A] bg-[#F2F2F2]"
                        }`}
                      >
                        {opt.name}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {!detailLoading && !detailError && matrix?.kind === "one_dim" && (
                <>
                  <p className="text-[14px] text-[#222] mb-2.5 leading-none">
                    {matrix.dimLabel}: <span className="font-semibold">{selectedColorLabel}</span>
                  </p>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {matrix.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedOneDimId(opt.id)}
                        className={`min-w-[38px] h-[38px] px-2 rounded-[10px] border-2 text-[12px] font-medium ${
                          selectedOneDimId === opt.id ? "border-[#3B1550] bg-[#EFE8F4]" : "border-[#CFCFCF] bg-white"
                        }`}
                        style={opt.swatchHex ? { backgroundColor: opt.swatchHex } : undefined}
                        aria-label={opt.name}
                        title={opt.name}
                      >
                        {!opt.swatchHex ? opt.name : selectedOneDimId === opt.id ? <Check className="w-4 h-4 text-white mx-auto drop-shadow" /> : null}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {!detailLoading && !detailError && matrix?.kind === "variants_only" && (
                <>
                  <p className="text-[14px] text-[#222] mb-2.5 leading-none">Choose option</p>
                  <div className="flex items-center gap-3 flex-wrap">
                    {matrix.chips.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedVariantOnlyId(opt.id)}
                        className={`px-4 h-[34px] rounded-[10px] border text-[13px] leading-none ${
                          selectedVariantOnlyId === opt.id
                            ? "border-[#3B1550] text-[#3B1550] bg-[#EFE8F4] font-semibold"
                            : "border-[#D6D6D6] text-[#3A3A3A] bg-[#F2F2F2]"
                        }`}
                      >
                        {opt.name}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleBuyNow}
                className="h-[42px] rounded-[10px] bg-[#D8D4DC] text-[#3B1550] text-[13px] font-semibold"
              >
                Buy Now
              </button>
              <button
                type="button"
                onClick={() => void handleAddToCart()}
                disabled={
                  cartMutating || detailLoading || detailError || !resolvedVariant
                }
                className="h-[42px] rounded-[10px] bg-[#3B1550] text-white text-[13px] font-semibold disabled:opacity-50 disabled:pointer-events-none"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ProductListCard;
