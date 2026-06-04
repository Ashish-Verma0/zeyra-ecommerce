import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useProductDetail } from "@/hooks/useProductDetail";
import { useCategoryProducts } from "@/hooks/useCategoryProducts";
import { SALEOR_CHANNEL } from "@/api/apiRoutes";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { buildWishlistItemId } from "@/hooks/useWishlist";
import { useToast } from "@/hooks/use-toast";
import { isShopLoginRequiredError } from "@/utils/shopAuth";
import {
  parseEditorJsDescription,
  stripHtmlTags,
} from "@/utils/productDescription";
import { buildProductSpecSections } from "@/utils/productDetailSections";
import { getProductDisplayPricing } from "@/utils/productDisplayPricing";
import { resolveMediaUrl } from "@/utils/mediaUrl";
import {
  buildQuickViewMatrix,
  findVariant,
  secondaryOptionsForColor,
} from "@/utils/quickViewVariantMatrix";
import {
  Star,
  ChevronRight,
  Heart,
  Share2,
  Check,
} from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import "../styles/ProductDetails.css";
import ProductDetailBanner from "../components/ProductDetailBanner";
import ProductCarousel from "@/components/ProductCarousel";
import CustomersReviews from "@/components/CustomersReviews";
import ProductSpecifications from "../components/ProductSpecifications";

const ProductDetail = () => {
  const { id: routeParam } = useParams<{ id: string }>();
  const identifier = routeParam?.trim() || null;

  const { product, isLoading, isError, error } = useProductDetail(identifier, SALEOR_CHANNEL);
  const { addToCart, isMutating: cartMutating } = useCart();
  const {
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
    isUpdating: wishlistUpdating,
  } = useWishlist();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [wishlistBusy, setWishlistBusy] = useState(false);

  const categorySlug = product?.category?.slug ?? null;
  const { categoryData: relatedCategoryData, isLoading: relatedLoading } =
    useCategoryProducts(categorySlug);

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedColorId, setSelectedColorId] = useState("");
  const [selectedSecondaryId, setSelectedSecondaryId] = useState("");
  const [selectedOneDimId, setSelectedOneDimId] = useState("");
  const [selectedVariantOnlyId, setSelectedVariantOnlyId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  const matrix = useMemo(() => buildQuickViewMatrix(product ?? null), [product]);

  const secondaryList = useMemo(() => {
    if (matrix.kind !== "two_dim" || !selectedColorId) return [];
    return secondaryOptionsForColor(
      matrix.variants,
      matrix.colorSlug,
      selectedColorId,
      matrix.secondarySlug,
    );
  }, [matrix, selectedColorId]);

  const selectedVariantData = useMemo(() => {
    if (!product?.variants?.length) return null;
    if (matrix.kind === "two_dim" && selectedColorId && selectedSecondaryId) {
      return findVariant(
        product.variants,
        matrix.colorSlug,
        selectedColorId,
        matrix.secondarySlug,
        selectedSecondaryId,
      );
    }
    if (matrix.kind === "one_dim" && selectedOneDimId) {
      return findVariant(product.variants, matrix.dimSlug, selectedOneDimId, null, null);
    }
    if (matrix.kind === "variants_only" && selectedVariantOnlyId) {
      return product.variants.find((v) => v.id === selectedVariantOnlyId) ?? null;
    }
    return product.variants[0] ?? null;
  }, [product, matrix, selectedColorId, selectedSecondaryId, selectedOneDimId, selectedVariantOnlyId]);

  useEffect(() => {
    setSelectedImageIndex(0);
    setQuantity(1);
    setIsDescriptionExpanded(false);
    setSelectedColorId("");
    setSelectedSecondaryId("");
    setSelectedOneDimId("");
    setSelectedVariantOnlyId("");
  }, [product?.id]);

  useEffect(() => {
    if (!product || matrix.kind === "empty") return;

    if (matrix.kind === "two_dim") {
      const colorId = matrix.colorOptions[0]?.id ?? "";
      setSelectedColorId(colorId);
      if (colorId) {
        const sec = secondaryOptionsForColor(
          matrix.variants,
          matrix.colorSlug,
          colorId,
          matrix.secondarySlug,
        );
        setSelectedSecondaryId(sec[0]?.id ?? "");
      }
    } else if (matrix.kind === "one_dim") {
      setSelectedOneDimId(matrix.options[0]?.id ?? "");
    } else if (matrix.kind === "variants_only") {
      setSelectedVariantOnlyId(matrix.chips[0]?.id ?? "");
    }
  }, [product?.id, matrix]);

  const descriptionData = useMemo(
    () => parseEditorJsDescription(product?.description ?? null),
    [product?.description],
  );
  const descriptionText = descriptionData.text;
  const isDescriptionHtml = descriptionData.isHtml;

  const specSections = useMemo(
    () => (product ? buildProductSpecSections(product) : []),
    [product],
  );

  const brandAttribute = useMemo(() => {
    if (!product) return null;
    return (
      product.attributes?.find(
        (attr) =>
          attr.attribute.slug.toLowerCase() === "brand" ||
          attr.attribute.name.toLowerCase() === "brand",
      ) ?? null
    );
  }, [product]);

  const galleryMedia = useMemo(() => {
    if (!product) return [];
    const fromMedia = (product.media ?? []).map((m) => ({
      id: m.id,
      url: resolveMediaUrl(m.url) || m.url,
      alt: m.alt,
    }));
    if (fromMedia.length > 0) return fromMedia;
    if (product.thumbnail?.url) {
      return [
        {
          id: "thumbnail",
          url: resolveMediaUrl(product.thumbnail.url) || product.thumbnail.url,
          alt: product.thumbnail.alt,
        },
      ];
    }
    return [];
  }, [product]);

  const mainImage = galleryMedia[selectedImageIndex] ?? galleryMedia[0] ?? null;

  const { displayPrice, compareAtPrice, discountPercent } = useMemo(
    () => getProductDisplayPricing(product, selectedVariantData),
    [product, selectedVariantData],
  );

  const currency = displayPrice?.currency ?? "USD";

  const formatPrice = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

  const ratingMeta = product?.metadata?.find((m) => m.key === "rating");
  const reviewsCountMeta = product?.metadata?.find((m) => m.key === "reviews_count");
  const rating =
    product?.rating != null && !Number.isNaN(product.rating)
      ? product.rating
      : ratingMeta
        ? parseFloat(ratingMeta.value)
        : null;
  const reviewsCount =
    product?.reviewsCount != null && product.reviewsCount !== ""
      ? parseInt(product.reviewsCount, 10)
      : reviewsCountMeta
        ? parseInt(reviewsCountMeta.value, 10)
        : null;

  const descriptionPreview = useMemo(() => {
    if (!descriptionText) return "";
    if (isDescriptionHtml) {
      const plain = stripHtmlTags(descriptionText);
      return plain.length > 200 ? `${plain.slice(0, 200)}…` : plain;
    }
    return descriptionText.length > 150
      ? `${descriptionText.slice(0, 150)}…`
      : descriptionText;
  }, [descriptionText, isDescriptionHtml]);

  const relatedProducts = useMemo(() => {
    if (!product || !relatedCategoryData?.products?.length) return [];
    return relatedCategoryData.products
      .filter((p) => p.id !== product.id)
      .slice(0, 12)
      .map((p) => ({
        id: p.slug || p.id,
        image: p.image ?? "",
        name: p.name,
        price: typeof p.price === "number" ? p.price : 0,
        rating: rating ?? 4.5,
        colors: p.colors,
      }));
  }, [product, relatedCategoryData, rating]);

  const selectedColorLabel =
    matrix.kind === "two_dim"
      ? matrix.colorOptions.find((o) => o.id === selectedColorId)?.name ?? ""
      : "";

  const selectedSecondaryLabel =
    matrix.kind === "two_dim"
      ? secondaryList.find((o) => o.id === selectedSecondaryId)?.name ?? ""
      : "";

  const incrementQuantity = () => setQuantity((prev) => prev + 1);
  const decrementQuantity = () => setQuantity((prev) => Math.max(1, prev - 1));

  const wishlistColor =
    matrix.kind === "two_dim" && selectedColorId ? selectedColorLabel || null : null;
  const wishlistVariantId = selectedVariantData?.id ?? null;
  const inWishlist =
    product && wishlistVariantId
      ? isInWishlist(product.id, wishlistVariantId, wishlistColor)
      : false;

  const handleWishlistToggle = async () => {
    if (!product || !selectedVariantData) {
      toast({
        title: "Select options",
        description: "Please choose all product options before saving to wishlist.",
        variant: "destructive",
      });
      return;
    }

    setWishlistBusy(true);
    try {
      const wishlistId = buildWishlistItemId(
        product.id,
        selectedVariantData.id,
        wishlistColor,
      );

      if (inWishlist) {
        await removeFromWishlist(wishlistId);
        toast({ title: "Removed", description: "Item removed from wishlist." });
        return;
      }

      await addToWishlist({
        productId: product.id,
        variantId: selectedVariantData.id,
        variantName: selectedVariantData.name || null,
        color: wishlistColor,
        name: product.name,
        image: mainImage?.url || resolveMediaUrl(product.thumbnail?.url) || "",
        price: displayPrice?.amount ?? 0,
        currency: displayPrice?.currency ?? "USD",
        quantity: 1,
        sku: selectedVariantData.sku,
      });
    } catch {
      toast({
        title: "Error",
        description: "Could not update wishlist.",
        variant: "destructive",
      });
    } finally {
      setWishlistBusy(false);
    }
  };

  const buildCartPayload = () => {
    if (!product || !selectedVariantData) return null;
    const imageUrl = mainImage?.url || resolveMediaUrl(product.thumbnail?.url) || "";
    const price = displayPrice?.amount ?? 0;
    const variantName = selectedVariantData.name || null;
    let color: string | null = null;
    if (matrix.kind === "two_dim" && selectedColorId) {
      color = selectedColorLabel || null;
    }

    return {
      productId: product.id,
      categoryId: product.category?.id ?? null,
      variantId: selectedVariantData.id,
      variantName,
      color,
      name: product.name,
      image: imageUrl,
      price,
      currency: displayPrice?.currency ?? "USD",
      quantity,
      sku: selectedVariantData.sku,
    };
  };

  const handleAddToCart = async () => {
    const payload = buildCartPayload();
    if (!payload) {
      toast({
        title: "Select options",
        description: "Please choose all product options before adding to cart.",
        variant: "destructive",
      });
      return;
    }

    try {
      await addToCart(payload);
      toast({
        title: "Added to Cart",
        description: `${product!.name} has been added to your cart.`,
      });
    } catch (err) {
      if (isShopLoginRequiredError(err)) return;
      toast({
        title: "Error",
        description: "Could not add item to cart. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleBuyNow = async () => {
    const payload = buildCartPayload();
    if (!payload) {
      toast({
        title: "Select options",
        description: "Please choose all product options before checkout.",
        variant: "destructive",
      });
      return;
    }

    try {
      await addToCart(payload);
      navigate("/cart");
    } catch (err) {
      if (isShopLoginRequiredError(err)) return;
      toast({
        title: "Error",
        description: "Could not proceed to checkout. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background productdetail">
        <Header variant="solid" />
        <main className="section-container py-12">
          <p className="text-muted-foreground">Loading product…</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="min-h-screen bg-background productdetail">
        <Header variant="solid" />
        <main className="section-container py-12 text-center">
          <p className="text-destructive mb-4">
            {error instanceof Error ? error.message : "Product not found"}
          </p>
          <Link to="/products" className="text-primary underline">
            Back to products
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const categoryLink = product.category
    ? `/products?category=${encodeURIComponent(product.category.slug)}`
    : "/products";

  return (
    <div className="min-h-screen bg-background productdetail">
      <Header variant="solid" />

      <main className="section-container py-6 md:py-8">
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6 flex-wrap">
          <Link to="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="w-4 h-4" />
          <Link to="/products" className="hover:text-foreground transition-colors">
            Products
          </Link>
          {product.category && (
            <>
              <ChevronRight className="w-4 h-4" />
              <Link to={categoryLink} className="hover:text-foreground transition-colors">
                {product.category.name}
              </Link>
            </>
          )}
          <ChevronRight className="w-4 h-4" />
          <span className="text-foreground">{product.name}</span>
        </nav>

        <div className="grid lg:grid-cols-2 gap-8 md:gap-12 mb-8">
          <div className="space-y-4 pr-4 pl-2 lg:pr-0 lg:pl-0">
            <div className="relative bg-secondary rounded-xl aspect-square overflow-hidden border border-border">
              {mainImage ? (
                <img
                  src={mainImage.url}
                  alt={mainImage.alt || product.name}
                  className="w-full h-full object-contain p-4"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No Image
                </div>
              )}
            </div>

            {galleryMedia.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {galleryMedia.map((media, index) => (
                  <button
                    key={media.id}
                    type="button"
                    onClick={() => setSelectedImageIndex(index)}
                    className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                      selectedImageIndex === index
                        ? "border-[#3B1550]"
                        : "border-[#C2B6C9]"
                    }`}
                  >
                    <img
                      src={media.url}
                      alt={media.alt || `${product.name} ${index + 1}`}
                      className="w-full h-full object-contain bg-secondary p-1"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6 pr-4 pl-4 lg:pr-0 lg:pl-0">
            <div>
              {product.category?.name && (
                <p className="text-[12px] font-bold text-[#3B1550] mb-1 uppercase tracking-wide">
                  {product.category.name}
                </p>
              )}
              <div className="flex items-start justify-between mb-2">
                <h1 className="text-[30px] md:text-[48px] text-foreground pr-4">
                  {product.name}
                </h1>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleWishlistToggle()}
                    disabled={wishlistBusy || wishlistUpdating}
                    className="backdrop-blur-[20px] shadow-[0px_1px_8px_0px_#0000001A] w-[60px] h-[60px] rounded-[60px] p-2 hover:bg-secondary rounded-md transition-colors flex justify-center items-center disabled:opacity-50"
                    aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                  >
                    <Heart
                      className={`w-5 h-5 ${
                        inWishlist ? "fill-[#3B1550] text-[#3B1550]" : ""
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    className="backdrop-blur-[20px] shadow-[0px_1px_8px_0px_#0000001A] w-[60px] h-[60px] rounded-[60px] p-2 hover:bg-secondary rounded-md transition-colors flex justify-center items-center"
                    aria-label="Share"
                  >
                    <Share2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {(rating != null || reviewsCount != null) && (
                <div className="flex items-center gap-2 mb-4">
                  {rating != null && (
                    <div className="inline-flex items-center gap-1.5 px-2 py-1 border border-border rounded-md">
                      <Star className="w-4 h-4 fill-primary text-primary" />
                      <span className="text-sm font-medium text-foreground">
                        {rating.toFixed(1)}
                      </span>
                    </div>
                  )}
                  {reviewsCount != null && (
                    <span className="text-base text-muted-foreground">
                      {reviewsCount} Reviews
                    </span>
                  )}
                </div>
              )}
            </div>

            {descriptionText && (
              <div className="text-base text-muted-foreground leading-relaxed">
                {isDescriptionHtml ? (
                  <>
                    <div
                      className={`text-black prose prose-sm max-w-none ${!isDescriptionExpanded ? "line-clamp-4" : ""}`}
                      dangerouslySetInnerHTML={{
                        __html: descriptionText,
                      }}
                    />
                    {stripHtmlTags(descriptionText).length > 200 && (
                      <button
                        type="button"
                        onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                        className="text-primary cursor-pointer hover:underline ml-1 mt-1"
                      >
                        {isDescriptionExpanded ? " Less" : " More"}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-black">
                      {isDescriptionExpanded ? descriptionText : descriptionPreview}
                    </p>
                    {descriptionText.length > 150 && (
                      <button
                        type="button"
                        onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                        className="text-primary cursor-pointer hover:underline ml-1 mt-1"
                      >
                        {isDescriptionExpanded ? " Less" : " More"}
                      </button>
                    )}
                  </>
                )}
              </div>
            )}

            {matrix.kind === "two_dim" && (
              <>
                <div>
                  <label className="block text-sm text-foreground mb-2">
                    {matrix.colorLabel}: <strong>{selectedColorLabel}</strong>
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {matrix.colorOptions.map((opt) => {
                      const fill = opt.swatchHex ?? "#E8E8E8";
                      const isSelected = selectedColorId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedColorId(opt.id);
                            const sec = secondaryOptionsForColor(
                              matrix.variants,
                              matrix.colorSlug,
                              opt.id,
                              matrix.secondarySlug,
                            );
                            setSelectedSecondaryId(sec[0]?.id ?? "");
                          }}
                          className={`w-[42px] h-[42px] rounded-[12px] border-2 p-2 transition-all relative ${
                            isSelected ? "border-primary scale-110" : "border-border"
                          }`}
                          style={{ backgroundColor: fill }}
                          title={opt.name}
                        >
                          {isSelected && (
                            <Check className="w-5 h-5 text-white absolute inset-0 m-auto drop-shadow-lg" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    {matrix.secondaryLabel}: <strong>{selectedSecondaryLabel}</strong>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {secondaryList.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedSecondaryId(opt.id)}
                        className={`px-4 py-3 text-sm font-bold rounded-2xl border shadow-[0px_1px_2px_0px_#0000001A] ${
                          selectedSecondaryId === opt.id
                            ? "border-[#3B1550] bg-gray-200"
                            : "border-[#E7E7E7] hover:border-primary/50"
                        }`}
                      >
                        {opt.name}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {matrix.kind === "one_dim" && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {matrix.dimLabel}
                </label>
                <div className="flex flex-wrap gap-2">
                  {matrix.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOneDimId(opt.id)}
                      className={`px-4 py-3 text-sm font-bold rounded-2xl border shadow-[0px_1px_2px_0px_#0000001A] ${
                        selectedOneDimId === opt.id
                          ? "border-[#3B1550] bg-gray-200"
                          : "border-[#E7E7E7] hover:border-primary/50"
                      }`}
                    >
                      {opt.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {matrix.kind === "variants_only" && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Options
                </label>
                <div className="flex flex-wrap gap-2">
                  {matrix.chips.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setSelectedVariantOnlyId(chip.id)}
                      className={`px-4 py-3 text-sm font-bold rounded-2xl border shadow-[0px_1px_2px_0px_#0000001A] ${
                        selectedVariantOnlyId === chip.id
                          ? "border-[#3B1550] bg-gray-200"
                          : "border-[#E7E7E7] hover:border-primary/50"
                      }`}
                    >
                      {chip.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {brandAttribute && brandAttribute.values.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Brand
                </label>
                <div className="text-sm text-muted-foreground">
                  {brandAttribute.values.map((val) => val.name || val.value).join(", ")}
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4">
                <div className="flex items-center border border-[#3B1550] rounded-[16px] w-fit">
                  <button
                    type="button"
                    onClick={decrementQuantity}
                    className="text-lg font-bold px-3 py-2 hover:bg-secondary transition-colors disabled:opacity-50"
                    disabled={quantity <= 1}
                  >
                    -
                  </button>
                  <span className="px-4 py-2 min-w-[60px] text-center border-x border-border">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={incrementQuantity}
                    className="text-lg font-bold px-3 py-2 hover:bg-secondary rounded-[16px] transition-colors"
                  >
                    +
                  </button>
                </div>

                <div className="flex-1 w-full">
                  {displayPrice && (
                    <div className="flex items-baseline gap-3 flex-wrap">
                      <span className="text-[32px] font-bold text-foreground">
                        {formatPrice(displayPrice.amount)}
                      </span>
                      {compareAtPrice &&
                        compareAtPrice.amount > displayPrice.amount && (
                          <span className="text-[25px] lg:text-[32px] text-muted-foreground line-through font-normal">
                            {formatPrice(compareAtPrice.amount)}
                          </span>
                        )}
                      {discountPercent != null && discountPercent > 0 && (
                        <span className="w-[86px] h-[30px] bg-[linear-gradient(130.3deg,#3B1550_14.58%,#7921A9_85.05%)] rounded-[10px] p-[10px] text-white text-[14px] font-bold flex items-center justify-center leading-[12px]">
                          Save {discountPercent}%
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => void handleBuyNow()}
                  disabled={cartMutating || matrix.kind === "empty"}
                  className="flex-1 px-6 py-3 h-[56px] text-primary-500 bg-[#EBE8EE] font-bold rounded-md hover:bg-muted/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {cartMutating ? "Processing..." : "Buy Now"}
                </button>
                <button
                  type="button"
                  onClick={() => void handleAddToCart()}
                  disabled={cartMutating || matrix.kind === "empty"}
                  className="text-base font-bold bg-[#3B1550] flex-1 px-6 py-3 text-white rounded-md hover:opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {cartMutating ? "Adding..." : "Add to Cart"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <section>
        <ProductDetailBanner />
      </section>

      <main className="section-container py-6 md:py-8">
        <div className="mb-12">
          {specSections.length > 0 && (
            <ProductSpecifications title="Product Details" sections={specSections} />
          )}
          <CustomersReviews productId={product?.id ?? null} />
        </div>

        {relatedLoading && (
          <p className="text-sm text-muted-foreground mb-4">Loading related products…</p>
        )}
        {!relatedLoading && relatedProducts.length > 0 && (
          <ProductCarousel title="You may also like" products={relatedProducts} />
        )}
      </main>

      <Footer />
    </div>
  );
};

export default ProductDetail;
