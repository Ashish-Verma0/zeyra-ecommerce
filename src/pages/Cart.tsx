import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import CartPageSkeleton from "@/components/cart/CartPageSkeleton";
import CartActiveStoreOffer from "@/components/cart/CartActiveStoreOffer";
import CartCouponsPanel from "@/components/cart/CartCouponsPanel";
import CouponsDialog from "@/components/cart/CouponsDialog";
import { useCartPromo } from "@/hooks/useCartPromo";
import { getUserAppliedVoucher, getUserAppliedVoucherType } from "@/utils/cartPromoSession";
import { useToast } from "@/hooks/use-toast";
import { isShopLoginRequiredError } from "@/utils/shopAuth";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ZeyraLogo from "../assets/zeyra-logo-white-cart.svg";
import SecureLogo from "../assets/secure.svg";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import ConfirmIcon from "../assets/confirm-icon.svg";
import {
  CheckCircle2,
  Circle,
  Minus,
  Plus,
  ShieldCheck,
  TicketPercent,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import CartAddressSection from "@/components/CartAddressSection";
import CartPaymentSection, { type CartPaymentListItem } from "@/components/CartPaymentSection";
import CheckoutProcessingSkeleton from "@/components/cart/CheckoutProcessingSkeleton";
import { useAddresses } from "@/hooks/useAddresses";
import { useAddressShippingPreview } from "@/hooks/useAddressShippingPreview";
import { useCheckoutFlow } from "@/hooks/useCheckoutFlow";
import {
  bankInputToSavedMethod,
  cardInputToSavedMethod,
  mapCheckoutGateways,
  mergeBankUpdate,
  mergeCardUpdate,
  usePaymentMethods,
} from "@/hooks/usePaymentMethods";
import { useWallet } from "@/hooks/useWallet";
import {
  buildOrderConfirmationSummary,
  getCartDisplaySummary,
  ORDER_SUMMARY_STORAGE_KEY,
  LAST_ORDER_STORAGE_KEY,
} from "@/utils/checkoutSummary";
import {
  buildOrderSnapshot,
  resolvePaymentLabel,
  saveOrderSnapshot,
} from "@/utils/orderSnapshot";
import { useAuth } from "@/hooks/useAuth";
import { useAuthModal } from "@/contexts/AuthModalContext";
import {
  ensureGuestCheckoutEmail,
  getGuestCheckoutEmail,
  isValidGuestEmail,
} from "@/utils/guestCheckout";
import { getCheckoutId } from "@/hooks/useCheckout";
import { buildCheckoutLinePriceMap } from "@/utils/checkoutLinePricing";

const CHECKOUT_STEPS = [
  { id: "cart", label: "Cart" },
  { id: "address", label: "Address" },
  { id: "payment", label: "Payment" },
] as const;

const Cart = () => {
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [openCoupons, setOpenCoupons] = useState(false);
  const { openLogin } = useAuthModal();
  const [promoInput, setPromoInput] = useState("");
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"cart" | "wishlist">("cart");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [checkoutStep, setCheckoutStep] = useState<
    "cart" | "address" | "payment" | "processing"
  >("cart");
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [selectedPaymentId, setSelectedPaymentId] = useState("");
  const [useWalletBalance, setUseWalletBalance] = useState(false);
  const [isCheckoutBusy, setIsCheckoutBusy] = useState(false);
  const [updatingLineId, setUpdatingLineId] = useState<string | null>(null);
  const [guestCheckoutActive, setGuestCheckoutActive] = useState(false);
  const [guestEmail, setGuestEmail] = useState(() => getGuestCheckoutEmail());
  const {
    items,
    checkout,
    summary,
    addToCart,
    removeFromCart,
    updateQuantity,
    getCurrency,
    clearCart,
    isLoading: cartLoading,
    isMutating: cartMutating,
  } = useCart();
  const {
    items: wishlistItems,
    addToWishlist,
    removeFromWishlist,
    isLoading: wishlistLoading,
    isUpdating: wishlistUpdating,
  } = useWishlist();
  const handleRemoveClick = (id: string) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      if (activeTab === "cart") {
        await removeFromCart(deleteId);
      } else {
        await removeFromWishlist(deleteId);
      }
    } catch {
      toast({
        title: "Error",
        description: "Could not remove item. Please try again.",
        variant: "destructive",
      });
    }
    setDeleteId(null);
  };
  const currency = summary?.currency ?? getCurrency();
  const cartCount = String(items.length).padStart(2, "0");
  const wishlistCount = String(wishlistItems.length).padStart(2, "0");
  const displayedItems = activeTab === "cart" ? items : wishlistItems;

  const formatPrice = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  const shippingAmount = checkout?.shippingPrice?.gross?.amount ?? 0;

  const {
    addresses,
    isLoading: addressesLoading,
    isFetching: addressesFetching,
    isError: addressesError,
    error: addressesQueryError,
    refetch: refetchAddresses,
    createAddress,
    updateAddress,
    deleteAddress,
    isSaving: addressSaving,
  } = useAddresses();

  const {
    savedMethods,
    isLoading: paymentsLoading,
    isError: paymentsError,
    error: paymentsQueryError,
    addMethod,
    updateMethod,
    deleteMethod,
    isSaving: paymentSaving,
  } = usePaymentMethods();

  const { wallet, isLoading: walletLoading } = useWallet(currency);
  const { applyAddressToCheckout, payAndCompleteCheckout, isApplyingAddress, isCompleting } =
    useCheckoutFlow();

  const shippingVoucherCodeForPreview = useMemo(
    () =>
      checkoutStep === "address" &&
      isAuthenticated &&
      getUserAppliedVoucherType() === "SHIPPING"
        ? getUserAppliedVoucher()
        : null,
    [checkoutStep, isAuthenticated],
  );

  const {
    shippingAmount: previewShippingAmount,
    shippingCurrency,
    shippingMethodName,
    shippingMethods,
    selectedDeliveryMethodId,
    selectedShippingMethodListPrice,
    isShippingLoading,
    isShippingReady,
    isShippingStale,
    isPreviewMutating,
    isUpdatingShippingMethod,
    shippingError,
    updateShippingMethod,
    waitForAddressPreview,
  } = useAddressShippingPreview(
    checkoutStep === "address",
    selectedAddressId,
    addresses,
    shippingVoucherCodeForPreview,
  );

  const {
    applicableCoupons,
    featuredCoupon,
    appliedCoupon,
    appliedVoucherCode,
    userAppliedVoucherCode,
    couponsLoading,
    couponsError,
    isPromoMutating,
    isCouponRefreshing,
    requestApplyCoupon,
    requestRemoveCoupon,
    isCouponAppliedOnCard,
    isCouponPendingOnCard,
  } = useCartPromo({
    cartItems: items,
    checkout,
    summary,
    shippingAmount: previewShippingAmount,
    defaultAddress: addresses.find((a) => a.isDefault) ?? null,
    hasAddresses: addresses.length > 0,
    selectedCheckoutAddress:
      addresses.find((a) => a.id === selectedAddressId) ?? null,
    isShippingPreviewStale: checkoutStep === "address" && isShippingStale,
    addressPreviewHandlesShippingVoucher: Boolean(shippingVoucherCodeForPreview),
    useSelectedAddressForShippingVoucher: checkoutStep === "address",
  });

  const linePriceById = useMemo(
    () => buildCheckoutLinePriceMap(checkout?.lines),
    [checkout?.lines],
  );

  const isShippingVoucher =
    appliedCoupon?.type === "SHIPPING" ||
    getUserAppliedVoucherType() === "SHIPPING";

  const displaySummary = useMemo(
    () =>
      getCartDisplaySummary(
        summary,
        checkout,
        checkoutStep,
        isAuthenticated,
        previewShippingAmount,
        userAppliedVoucherCode,
        checkoutStep === "address" && isShippingStale,
        isShippingVoucher,
        selectedShippingMethodListPrice,
      ),
    [
      summary,
      checkout,
      checkoutStep,
      isAuthenticated,
      previewShippingAmount,
      userAppliedVoucherCode,
      isShippingStale,
      isShippingVoucher,
      selectedShippingMethodListPrice,
    ],
  );

  const isShippingCouponSyncing =
    checkoutStep === "address" &&
    isShippingVoucher &&
    (isPreviewMutating || isShippingStale);

  const isCouponBusy = isPromoMutating || isCouponRefreshing || isShippingCouponSyncing;

  const showCouponInSummary =
    Boolean(appliedVoucherCode) &&
    !(checkoutStep === "address" && isShippingStale) &&
    !isCouponBusy;

  const itemsSubtotal = displaySummary?.itemsSubtotal ?? 0;
  const showItemsSubtotalOnly = displaySummary?.showItemsSubtotalOnly ?? false;
  const totalMrp = displaySummary?.totalMrp ?? 0;
  const discountOnMrp = displaySummary?.discountOnMrp ?? 0;
  const promotionName = displaySummary?.promotionName ?? null;
  const promotionDiscount = displaySummary?.promotionDiscount ?? 0;
  const couponDiscount = displaySummary?.couponDiscount ?? 0;
  const tax = displaySummary?.tax ?? 0;
  const platformFee = displaySummary?.platformFee ?? 0;
  const displayShipping = displaySummary?.shipping ?? 0;
  const netPayable = displaySummary?.netPayable ?? 0;
  const showTax = displaySummary?.showTax ?? false;
  const showShipping = displaySummary?.showShipping ?? false;

  const paymentGateways = useMemo(() => mapCheckoutGateways(checkout), [checkout]);

  const paymentListItems = useMemo((): CartPaymentListItem[] => {
    return savedMethods
      .filter((m) => m.isActive !== false)
      .map((m, index) => ({
        id: m.id,
        sectionLabel: m.isPrimary ? "DEFAULT OPTION" : index === 1 ? "OTHER OPTIONS" : "",
        title: m.title,
        subtitle: m.subtitle,
        tag: m.isPrimary ? "Primary" : undefined,
        methodType: m.type === "card" || m.type === "bank" ? m.type : undefined,
        cardLast4: m.cardLast4,
        bankName: m.bankName,
        expiry: m.expiry,
      }));
  }, [savedMethods]);

  const addressIdsKey = useMemo(
    () => addresses.map((a) => a.id).join(","),
    [addresses],
  );

  useEffect(() => {
    if (!addresses.length) {
      if (selectedAddressId) {
        setSelectedAddressId("");
      }
      if (checkoutStep === "address") {
        setCheckoutStep("cart");
      }
      return;
    }

    const defaultAddr = addresses.find((a) => a.isDefault) ?? addresses[0];

    if (!selectedAddressId || !addresses.some((a) => a.id === selectedAddressId)) {
      if (defaultAddr.id !== selectedAddressId) {
        setSelectedAddressId(defaultAddr.id);
      }
      return;
    }

    // Account tab changed default — cart step should follow new default for shipping preview.
    if (checkoutStep === "cart" && defaultAddr.id !== selectedAddressId) {
      setSelectedAddressId(defaultAddr.id);
    }
  }, [addresses, addressIdsKey, selectedAddressId, checkoutStep]);

  const needsDeliveryAddress =
    isAuthenticated &&
    !addressesLoading &&
    !addressesFetching &&
    addresses.length === 0;

  const shippingCouponBlocked =
    needsDeliveryAddress && getUserAppliedVoucherType() === "SHIPPING";

  useEffect(() => {
    const options = [
      ...paymentListItems.map((m) => m.id),
      ...paymentGateways.map((g) => `gateway-${g.id}`),
    ];
    if (!options.length) return;
    if (!selectedPaymentId || !options.includes(selectedPaymentId)) {
      const primary = savedMethods.find((m) => m.isPrimary);
      if (primary) setSelectedPaymentId(primary.id);
      else if (paymentListItems[0]) setSelectedPaymentId(paymentListItems[0].id);
      else if (paymentGateways[0]) setSelectedPaymentId(`gateway-${paymentGateways[0].id}`);
    }
  }, [paymentListItems, paymentGateways, savedMethods, selectedPaymentId]);

  const handleApplyPromo = async (code?: string, voucherType?: import("@/types/coupon").VoucherApplyType) => {
    try {
      await requestApplyCoupon(code ?? promoInput, voucherType);
      setPromoInput("");
      setOpenCoupons(false);
    } catch {
      /* toast from hook */
    }
  };

  const handleRemovePromo = async () => {
    try {
      await requestRemoveCoupon();
    } catch {
      toast({
        title: "Error",
        description: "Could not remove coupon. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getItemType = (name: string) =>
    /laptop/i.test(name) ? "Laptop" : "Smart Lock";

  const isListLoading =
    activeTab === "cart" ? cartLoading : wishlistLoading || wishlistUpdating;

  const moveToWishlist = async (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;

    try {
      await addToWishlist({
        productId: item.productId,
        variantId: item.variantId,
        variantName: item.variantName,
        color: item.color,
        name: item.name,
        image: item.image,
        price: item.price,
        currency: item.currency,
        quantity: item.quantity,
        sku: item.sku,
      });
      await removeFromCart(itemId);
    } catch (error) {
      if (isShopLoginRequiredError(error)) return;
      toast({
        title: "Error",
        description: "Could not move item to wishlist.",
        variant: "destructive",
      });
    }
  };

  const moveToCart = async (itemId: string) => {
    const item = wishlistItems.find((w) => w.id === itemId);
    if (!item) return;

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
        quantity: item.quantity,
        sku: item.sku,
      });
      await removeFromWishlist(itemId);
    } catch (error) {
      if (isShopLoginRequiredError(error)) return;
      toast({
        title: "Error",
        description: "Could not move item to cart.",
        variant: "destructive",
      });
    }
  };

  const handleQuantityChange = async (lineId: string, quantity: number) => {
    const current = items.find((i) => i.id === lineId);
    if (!current || current.quantity === quantity) return;

    setUpdatingLineId(lineId);
    try {
      await updateQuantity(lineId, quantity);
    } catch (error) {
      toast({
        title: "Could not update quantity",
        description:
          error instanceof Error
            ? error.message
            : "Please refresh the page or add the product to cart again.",
        variant: "destructive",
      });
    } finally {
      setUpdatingLineId(null);
    }
  };

  const handleClearCart = async () => {
    try {
      await clearCart();
    } catch {
      toast({
        title: "Error",
        description: "Could not clear cart.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      setGuestCheckoutActive(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (checkoutStep === "address") {
      void refetchAddresses();
    }
  }, [checkoutStep, refetchAddresses]);

  const handleCheckoutContinue = useCallback(async () => {
    if (checkoutStep === "cart") {
      if (!items.length) {
        toast({
          title: "Cart is empty",
          description: "Add products before placing an order.",
          variant: "destructive",
        });
        return;
      }
      if (summary) {
        sessionStorage.setItem(ORDER_SUMMARY_STORAGE_KEY, JSON.stringify(summary));
      }
      if (isAuthenticated) {
        setCheckoutStep("address");
        return;
      }
      if (guestCheckoutActive) {
        setCheckoutStep("address");
        return;
      }
      openLogin({
        returnUrl: "/cart",
        allowGuest: true,
        onGuestContinue: () => {
          setGuestCheckoutActive(true);
          setCheckoutStep("address");
        },
      });
      return;
    }

    if (checkoutStep === "address") {
      if (!isAuthenticated && !isValidGuestEmail(guestEmail)) {
        toast({
          title: "Email required",
          description: "Enter a valid email to continue as guest.",
          variant: "destructive",
        });
        return;
      }
      const selected = addresses.find((a) => a.id === selectedAddressId);
      if (!selected) {
        toast({
          title: "Select an address",
          description: "Please add or select a delivery address.",
          variant: "destructive",
        });
        return;
      }
      setIsCheckoutBusy(true);
      try {
        const checkoutId = getCheckoutId();
        if (!checkoutId) {
          throw new Error("Cart session expired. Please refresh and try again.");
        }
        await waitForAddressPreview();
        if (!isAuthenticated) {
          await ensureGuestCheckoutEmail(checkoutId, guestEmail);
        }
        if (!isShippingReady) {
          await applyAddressToCheckout(selected);
        }
        setCheckoutStep("payment");
      } catch (error) {
        toast({
          title: "Address not saved",
          description: error instanceof Error ? error.message : "Could not update checkout address.",
          variant: "destructive",
        });
      } finally {
        setIsCheckoutBusy(false);
      }
      return;
    }

    if (checkoutStep === "payment") {
      if (!selectedPaymentId) {
        toast({
          title: "Select payment",
          description: "Choose a payment method or gateway to continue.",
          variant: "destructive",
        });
        return;
      }
      setCheckoutStep("processing");
      setIsCheckoutBusy(true);
      try {
        const order = await payAndCompleteCheckout({
          selectedPaymentId,
          gateways: paymentGateways,
          savedMethods,
          totalAmount: checkout?.totalPrice?.gross?.amount,
        });
        sessionStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(order));
        const confirmationSummary = buildOrderConfirmationSummary(checkout) ?? summary;
        if (confirmationSummary) {
          sessionStorage.setItem(
            ORDER_SUMMARY_STORAGE_KEY,
            JSON.stringify(confirmationSummary),
          );
          const selectedAddress = addresses.find((a) => a.id === selectedAddressId) ?? null;
          saveOrderSnapshot(
            buildOrderSnapshot({
              orderId: order.orderId ?? "",
              orderNumber: order.orderNumber ?? "",
              email: checkout?.email ?? null,
              address: selectedAddress,
              items: [...items],
              summary: confirmationSummary,
              paymentLabel: resolvePaymentLabel(
                selectedPaymentId,
                savedMethods,
                paymentGateways,
                paymentListItems,
              ),
              paymentStatus: order.paymentStatus,
            }),
          );
        }
        navigate("/order-success");
      } catch (error) {
        setCheckoutStep("payment");
        toast({
          title: "Payment failed",
          description:
            error instanceof Error
              ? error.message
              : "Could not complete checkout. Check payment gateway configuration in Saleor.",
          variant: "destructive",
        });
      } finally {
        setIsCheckoutBusy(false);
      }
    }
  }, [
    addresses,
    applyAddressToCheckout,
    checkoutStep,
    guestCheckoutActive,
    guestEmail,
    isAuthenticated,
    openLogin,
    payAndCompleteCheckout,
    checkout,
    paymentGateways,
    paymentListItems,
    savedMethods,
    items.length,
    navigate,
    selectedAddressId,
    selectedPaymentId,
    summary,
    toast,
    waitForAddressPreview,
    isShippingReady,
  ]);

  const addressErrorMessage = addressesError
    ? addressesQueryError instanceof Error
      ? addressesQueryError.message
      : "Could not load addresses."
    : null;

  const paymentErrorMessage = paymentsError
    ? paymentsQueryError instanceof Error
      ? paymentsQueryError.message
      : "Could not load payment methods."
    : null;

  const checkoutStepIndex =
    checkoutStep === "processing"
      ? CHECKOUT_STEPS.length - 1
      : CHECKOUT_STEPS.findIndex((s) => s.id === checkoutStep);

  const getStepState = (stepIndex: number): "completed" | "active" | "pending" => {
    if (stepIndex < checkoutStepIndex) return "completed";
    if (stepIndex === checkoutStepIndex) return "active";
    return "pending";
  };

  return (
    <div className="min-h-screen bg-white text-[#171717]">
      {/* HEADER */}
      <header className="min-h-[56px] sm:min-h-[64px] lg:h-[72px] border-b border-[#ECECEC] px-3 sm:px-4 md:px-6 py-2 sm:py-0 flex flex-col sm:flex-row flex-wrap items-center justify-between gap-y-2 gap-x-2">
        <Link to="/" className="shrink-0 flex items-center" aria-label="Go to Zeyra home">
          <img src={ZeyraLogo} alt="Zeyra" className="h-7 sm:h-8 w-auto cursor-pointer" />
        </Link>

        <div className="flex flex-1 min-w-0 items-center justify-center gap-2 sm:gap-3 md:gap-4 text-[14px] sm:text-[14px] order-3 w-full sm:order-none sm:w-auto sm:flex-none">
          {CHECKOUT_STEPS.map((step, index) => {
            const state = getStepState(index);
            return (
              <div
                key={step.id}
                className={`flex items-center gap-1 ${
                  state === "pending"
                    ? "text-[#A0A0A0] font-normal"
                    : state === "active"
                      ? "text-[#4B1668] font-bold"
                      : "text-[#4B1668] font-semibold"
                }`}
              >
                {state === "pending" ? (
                  <Circle className="w-[18px] h-[18px] text-[#A0A0A0]" />
                ) : (
                  <CheckCircle2
                    className={`w-[18px] h-[18px] text-white ${
                      state === "active" ? "fill-[#4B1668]" : "fill-[#1AAE76]"
                    }`}
                  />
                )}
                {step.label}
              </div>
            );
          })}
        </div>

        <div className="shrink-0 flex items-center gap-1 text-[8px] sm:text-[9px] font-semibold text-[#3B1850]">
          <img src={SecureLogo} />
          <span className="whitespace-nowrap text-[14px] font-bold">
            100% Secure
          </span>
        </div>
      </header>

      {/* BODY */}
      <main className="w-full px-[10px] sm:max-w-[1180px] sm:mx-auto sm:p-4">
        {checkoutStep === "processing" ? (
          <div className="min-h-[calc(100vh-90px)] flex flex-col items-center justify-center px-4 pb-16 sm:pb-24 text-center">
            <h2 className="text-xl sm:text-2xl md:text-[30px] font-semibold text-[#1D1D1D] leading-tight max-w-[20ch] sm:max-w-none">
              {isCompleting ? "Processing your order" : "Preparing checkout"}
            </h2>
            <p className="text-[14px] sm:text-[14px] text-[#414141] mt-2 max-w-sm px-2">
              {isCompleting ? "Please wait while we confirm your order with Saleor." : "Loading payment confirmation..."}
            </p>

            <div className="relative mt-8 sm:mt-10 w-[80px] h-[80px] sm:w-[104px] sm:h-[104px] rounded-full bg-[conic-gradient(#6E2596_0_22%,#ECECF1_22%_100%)] animate-spin">
              <div className="absolute inset-[6px] sm:inset-[8px] rounded-full bg-white" />
            </div>

            <Button
              className="mt-10 sm:mt-14 h-[40px]  px-5 sm:px-6 rounded-[8px] text-xs sm:text-[14px] font-bold text-white"
              onClick={() => setCheckoutStep("payment")}
              style={{
                background: "linear-gradient(90deg, #351049 0%, #4B1668 100%)",
              }}
            >
              Cancel Payment
            </Button>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row  max-w-[1100px] mx-auto min-h-[calc(100vh-90px)]">
            <section className="w-full lg:w-[720px] pt-4 pb-6  border-b border-[#ECECEC]">
              {checkoutStep === "cart" ? (
                <>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-3">
                    <div className="flex items-center gap-4 sm:gap-8 mb-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab("cart")}
                        className={`text-[24px] leading-none ${
                          activeTab === "cart"
                            ? "font-semibold text-[#111111]"
                            : "font-medium text-[#B8B8B8]"
                        }`}
                      >
                        Cart ({cartCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("wishlist")}
                        className={`text-[24px] leading-none ${
                          activeTab === "wishlist"
                            ? "font-semibold text-[#171717]"
                            : "font-medium text-[#B8B8B8]"
                        }`}
                      >
                        Wishlist ({wishlistCount})
                      </button>
                    </div>

                    {activeTab === "cart" && (
                      <button
                        type="button"
                        onClick={() => void handleClearCart()}
                        disabled={cartMutating || items.length === 0}
                        className="text-[14px] underline text-[#6B6B6B] self-start sm:self-auto disabled:opacity-50"
                      >
                        Clear Cart
                      </button>
                    )}
                  </div>

                  <div className="space-y-4 sm:space-y-6">
                    {isListLoading && <CartPageSkeleton />}
                    {!isListLoading && displayedItems.length === 0 && (
                      <div className="border border-dashed border-[#D7D7D7] rounded-[10px] px-4 py-8 text-center">
                        <p className="text-sm text-[#6B6B6B]">
                          {activeTab === "cart"
                            ? "Your cart is empty."
                            : "Your wishlist is empty."}
                        </p>
                      </div>
                    )}
                    {!isListLoading &&
                      displayedItems.map((item) => {
                      const saleorLinePrice =
                        activeTab === "cart" ? linePriceById.get(item.id) : undefined;
                      const payableTotal =
                        saleorLinePrice?.lineTotal ?? item.price * item.quantity;
                      const compareAtTotal = saleorLinePrice?.listTotal ?? null;

                      return (
                      <div
                        key={item.id}
                        className="border border-[#E8E8E8] rounded-[10px] px-3 py-3 sm:px-4 sm:py-[14px] shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 w-full">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-[120px] h-[120px] object-contain shrink-0 mx-auto sm:mx-0"
                            />

                            <div className="flex-1 min-w-0 text-center sm:text-left">
                              <p className="text-[12px] font-bold text-[#3B1550] mb-1 leading-none">
                                {getItemType(item.name)}
                              </p>

                              <h3 className="text-[18px] font-bold leading-[1.2] text-[#191919] line-clamp-2 sm:truncate sm:max-w-[310px]">
                                {item.name}
                              </h3>

                              <div className="mt-2 flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1 text-[14px] text-[#444]">
                                {item.variantName && (
                                  <p>Model : {item.variantName}</p>
                                )}
                                {item.color && <p>Color : {item.color}</p>}
                              </div>

                              <div className="flex flex-wrap justify-center sm:justify-start gap-3 mt-6 text-[14px] underline text-[#5A5A5A]">
                                {activeTab === "cart" ? (
                                  <>
                                    <button
                                      className="text-[#3B1550] text-[14px]"
                                      onClick={() => handleRemoveClick(item.id)}
                                    >
                                      Remove
                                    </button>
                                    <button
                                      className="text-[#3B1550] text-[14px]"
                                      type="button"
                                      onClick={() => moveToWishlist(item.id)}
                                    >
                                      Move to wishlist
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      className="text-[14px]"
                                      onClick={() => setDeleteId(item.id)}
                                    >
                                      Remove
                                    </button>
                                    <button
                                      type="button"
                                        className="text-[14px]"
                                      onClick={() => moveToCart(item.id)}
                                    >
                                      Move to cart
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            {activeTab === "cart" ? (
                              <div className="shrink-0 w-full sm:w-auto flex flex-col items-center sm:items-end gap-2 sm:ml-auto">
                               
                                <div className="border border-[#3B1550] rounded-md h-[30px] flex items-center overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveClick(item.id)}
                                    disabled={updatingLineId === item.id}
                                    className="h-full px-2 border-r border-[#D7D7D7] text-[#666] disabled:opacity-40"
                                  >
                                    <Trash2 className="w-[14px] h-[14px]" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleQuantityChange(
                                        item.id,
                                        item.quantity - 1,
                                      )
                                    }
                                    disabled={
                                      updatingLineId === item.id || item.quantity <= 1
                                    }
                                    className="px-2 text-[#666] disabled:opacity-40"
                                  >
                                    <Minus className="w-[12px] h-[12px]" />
                                  </button>

                                  <span className="w-6 text-center text-[14px]">
                                    {updatingLineId === item.id ? "…" : item.quantity}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleQuantityChange(
                                        item.id,
                                        item.quantity + 1,
                                      )
                                    }
                                    disabled={updatingLineId === item.id}
                                    className="px-2 text-[#666] disabled:opacity-40"
                                  >
                                    <Plus className="w-[12px] h-[12px]" />
                                  </button>
                                </div>

                              
                                <div className="mt-2 flex items-baseline gap-1.5 justify-center sm:justify-end">
                                  <span className="text-[16px] font-bold text-[#151515]">
                                    {formatPrice(payableTotal)}
                                  </span>
                                  {compareAtTotal != null && (
                                    <span className="text-[16px] text-[#929292] line-through">
                                      {formatPrice(compareAtTotal)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="shrink-0 ml-auto flex items-center justify-center sm:justify-start">
                                <div className="mt-2 flex items-baseline gap-1.5 justify-center sm:justify-end">
                                  <span className="text-[16px] font-bold text-[#151515]">
                                    {formatPrice(payableTotal)}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                    })}
                  </div>
                </>
              ) : (
                <>
                  {checkoutStep === "address" ? (
                    <>
                      {!isAuthenticated && guestCheckoutActive && (
                        <div className="mb-4 rounded-[10px] border border-[#E8E4EE] bg-[#FAF8FC] p-4">
                          <label className="text-[14px] font-bold block mb-2">
                            Guest email
                          </label>
                          <input
                            type="email"
                            value={guestEmail}
                            onChange={(e) => setGuestEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full border border-[#E7E7E7] h-[42px] text-[14px] rounded-lg px-3 outline-none focus:ring-2 focus:ring-[#E7E7E7]"
                          />
                          <p className="text-[11px] text-[#888] mt-2">
                            Order confirmation and updates will be sent to this email.
                          </p>
                        </div>
                      )}
                      <CartAddressSection
                      addresses={addresses}
                      selectedAddressId={selectedAddressId}
                      onSelectAddress={setSelectedAddressId}
                      isLoading={addressesLoading}
                      isFetching={addressesFetching}
                      isSaving={addressSaving}
                      errorMessage={addressErrorMessage}
                      shippingMethods={shippingMethods}
                      selectedDeliveryMethodId={selectedDeliveryMethodId}
                      shippingAmount={previewShippingAmount}
                      shippingCurrency={shippingCurrency}
                      shippingMethodName={shippingMethodName}
                      isShippingLoading={isShippingLoading}
                      shippingError={shippingError}
                      formatPrice={formatPrice}
                      onSelectShippingMethod={async (methodId) => {
                        try {
                          await updateShippingMethod(methodId);
                        } catch {
                          toast({
                            title: "Shipping not updated",
                            description: "Could not switch delivery method.",
                            variant: "destructive",
                          });
                        }
                      }}
                      onAddAddress={async (data) => {
                        try {
                          await createAddress(data);
                          toast({ title: "Address added", description: "Delivery address saved." });
                        } catch (error) {
                          toast({
                            title: "Could not add address",
                            description: error instanceof Error ? error.message : "Try again.",
                            variant: "destructive",
                          });
                          throw error;
                        }
                      }}
                      onUpdateAddress={async (id, data) => {
                        try {
                          await updateAddress({ id, form: data });
                          toast({ title: "Address updated", description: "Changes saved." });
                        } catch (error) {
                          toast({
                            title: "Could not update address",
                            description: error instanceof Error ? error.message : "Try again.",
                            variant: "destructive",
                          });
                          throw error;
                        }
                      }}
                      onDeleteAddress={async (id) => {
                        try {
                          await deleteAddress(id);
                          if (selectedAddressId === id) setSelectedAddressId("");
                          toast({ title: "Address removed", description: "Address deleted." });
                        } catch (error) {
                          toast({
                            title: "Could not delete address",
                            description: error instanceof Error ? error.message : "Try again.",
                            variant: "destructive",
                          });
                          throw error;
                        }
                      }}
                    />
                    </>
                  ) : (
                    <CartPaymentSection
                      walletBalance={formatPrice(wallet.balance)}
                      walletAmount={wallet.balance}
                      useWallet={useWalletBalance}
                      onToggleWallet={setUseWalletBalance}
                      methods={paymentListItems}
                      gateways={paymentGateways}
                      selectedPaymentId={selectedPaymentId}
                      onSelectPayment={setSelectedPaymentId}
                      isLoading={paymentsLoading || walletLoading}
                      isSaving={paymentSaving}
                      errorMessage={paymentErrorMessage}
                      formatPrice={formatPrice}
                      onAddCard={async (input) => {
                        await addMethod(cardInputToSavedMethod(input));
                        toast({ title: "Card saved", description: "Payment method added." });
                      }}
                      onAddBank={async (input) => {
                        await addMethod(bankInputToSavedMethod(input));
                        toast({ title: "Bank account saved", description: "Payment method added." });
                      }}
                      onUpdateCard={async (id, input) => {
                        const existing = savedMethods.find((m) => m.id === id);
                        if (!existing) {
                          throw new Error("Payment method not found");
                        }
                        await updateMethod(mergeCardUpdate(existing, input));
                        toast({ title: "Updated", description: "Payment method saved." });
                      }}
                      onUpdateBank={async (id, input) => {
                        const existing = savedMethods.find((m) => m.id === id);
                        if (!existing) {
                          throw new Error("Payment method not found");
                        }
                        await updateMethod(mergeBankUpdate(existing, input));
                        toast({ title: "Updated", description: "Payment method saved." });
                      }}
                      onDeleteMethod={async (id) => {
                        await deleteMethod(id);
                        if (selectedPaymentId === id) setSelectedPaymentId("");
                        toast({ title: "Removed", description: "Payment method deleted." });
                      }}
                    />
                  )}

                  <div className="mt-6 sm:mt-8 pt-4 border-t border-dashed border-[#DCDCDC]">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-[24px] sm:text-[18px] font-semibold leading-none">
                        Cart Items ({items.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setCheckoutStep("cart")}
                        className="text-[14px] underline text-[#6B6B6B]"
                      >
                        Edit Cart
                      </button>
                    </div>

                    <div className="space-y-3">
                      {displayedItems.map((item) => (
                        <div
                          key={`review-${item.id}`}
                          className="border border-[#E8E8E8] rounded-[10px] px-3 py-3 sm:px-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
                        >
                          <div className="flex items-start gap-3">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-[120px] h-[120px]  object-contain shrink-0 mx-auto sm:mx-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className=" mb-2 text-[12px] font-bold text-[#777] mb-0.5 leading-none">
                                {getItemType(item.name)}
                              </p>

                              <h3 className="text-[18px] font-bold leading-[1.2] text-[#191919] line-clamp-2 sm:truncate sm:max-w-[310px]">
                                {item.name}
                              </h3>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <span className=" text-center text-[14px] font-normal">
                                  Qty: {item.quantity}
                                </span>
                                <span className="text-[16px] font-bold text-[#151515]">
                                  {formatPrice(item.price * item.quantity)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </section>

            <aside className="w-full lg:w-[360px] pt-6 lg:pl-[40px]  lg:ml-[40px] border border-t-0 border-r-0 border-[#E7E7E7]">
              {checkoutStep === "cart" && (
                <>
                  {promotionName && promotionDiscount > 0 && (
                    <CartActiveStoreOffer
                      promotionName={promotionName}
                      promotionDiscount={promotionDiscount}
                      formatPrice={formatPrice}
                    />
                  )}
                  {shippingCouponBlocked && (
                    <p className="mb-3 rounded-lg border border-[#F5D0D0] bg-[#FFF5F5] px-3 py-2 text-[13px] text-[#B91C1C]">
                      Add a delivery address to use free shipping. Your coupon will apply again
                      after you save an address.
                    </p>
                  )}
                  <CartCouponsPanel
                    couponsLoading={couponsLoading}
                    couponsError={couponsError}
                    featuredCoupon={featuredCoupon}
                    appliedCoupon={appliedCoupon}
                    appliedVoucherCode={appliedVoucherCode}
                    isCouponBusy={isCouponBusy}
                    itemsCount={items.length}
                    promoInput={promoInput}
                    onPromoInputChange={setPromoInput}
                    onApply={(code, type) => void handleApplyPromo(code, type)}
                    onRemove={() => void handleRemovePromo()}
                    onOpenAll={() => setOpenCoupons(true)}
                    isCouponAppliedOnCard={isCouponAppliedOnCard}
                    isCouponPendingOnCard={isCouponPendingOnCard}
                  />
                </>
              )}

              <h3 className="text-[20px] font-semibold leading-none mb-3">
                Summary
              </h3>

              {needsDeliveryAddress && checkoutStep !== "cart" && (
                <p className="mb-3 rounded-lg border border-[#F5D0D0] bg-[#FFF5F5] px-3 py-2 text-[13px] text-[#B91C1C]">
                  No delivery address on file. Add an address in your account or below to
                  continue checkout.
                </p>
              )}

              {isCouponBusy && appliedVoucherCode && (
                <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#E8E4EE] bg-[#FAF8FC] px-3 py-2 text-[12px] text-[#4B1668]">
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden />
                  <span>Updating coupon for your selected address...</span>
                </div>
              )}

              <div className="space-y-1.5 text-[14px]">
                {(
                  [
                    ...(showItemsSubtotalOnly
                      ? [["Subtotal", formatPrice(itemsSubtotal), false] as const]
                      : promotionDiscount > 0 && promotionName
                        ? [
                            ["Total MRP", formatPrice(totalMrp), false] as const,
                            [
                              `Promotion (${promotionName})`,
                              `-${formatPrice(promotionDiscount)}`,
                              true,
                            ] as const,
                            ["Subtotal", formatPrice(itemsSubtotal), false] as const,
                          ]
                        : [
                            ["Total MRP", formatPrice(totalMrp), false] as const,
                            ...(discountOnMrp > 0
                              ? [
                                  [
                                    "Discount on MRP",
                                    `-${formatPrice(discountOnMrp)}`,
                                    true,
                                  ] as const,
                                ]
                              : []),
                          ]),
                    ...(showCouponInSummary
                      ? [["Coupon Discount", `-${formatPrice(couponDiscount)}`, true] as const]
                      : []),
                    ...(showShipping
                      ? [["Shipping", formatPrice(displayShipping), false] as const]
                      : []),
                    ...(showTax ? [["Tax", formatPrice(tax), false] as const] : []),
                    ["Platform Fee", formatPrice(platformFee), false],
                  ] as const
                ).map(([label, value, isDiscount], idx) => (
                  <div key={idx} className="flex justify-between">
                    <span className="text-[#5D5D5D]">{label}</span>
                    <span className={isDiscount ? "text-[#D44]" : ""}>
                      {value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-[#D7D7D7] my-3" />

              <div className="flex justify-between mb-5">
                <span className="text-[16px] font-semibold">Net Payable</span>
                <span className="text-[16px] font-semibold">
                  {formatPrice(netPayable)}
                </span>
              </div>

              <Button
                className="w-full h-[56px] rounded-[16px] text-[16px] font-semibold text-white mb-3"
                disabled={
                  isCheckoutBusy ||
                  isApplyingAddress ||
                  isCompleting ||
                  (checkoutStep === "cart" && (cartLoading || !items.length)) ||
                  (checkoutStep === "address" &&
                    (addressesLoading ||
                      addressesFetching ||
                      !addresses.length ||
                      (!isAuthenticated && !isValidGuestEmail(guestEmail)))) ||
                  (checkoutStep === "payment" &&
                    (paymentsLoading || (!selectedPaymentId && !paymentGateways.length)))
                }
                onClick={() => void handleCheckoutContinue()}
                style={{
                  background:
                    "linear-gradient(90deg, #351049 0%, #4B1668 100%)",
                }}
              >
                {isCheckoutBusy || isApplyingAddress || isCompleting || isPreviewMutating
                  ? "Please wait..."
                  : checkoutStep === "cart"
                    ? "Place Order"
                    : checkoutStep === "address"
                      ? "Continue"
                      : "Pay & Place Order"}
              </Button>

              {checkoutStep !== "payment" && (
                <>
                  <Link to="/">
                    <Button className="w-full h-[42px] rounded-[16px] bg-[#EBE8EE] hover:bg-[#E2DDE6] text-[#2B2B2B] text-[14px] font-bold">
                      Continue Shopping
                    </Button>
                  </Link>

                  <p className="text-center text-[12px] mt-3 text-[#666] leading-[21px]">
                    By placing the order, you agree to Zeyra
                    <br />
                    <Link to="/terms" className="underline">
                      Terms of Use
                    </Link>{" "}
                    &amp;{" "}
                    <Link to="/privacy" className="underline">
                      Privacy Policy
                    </Link>
                  </p>
                </>
              )}
            </aside>
          </div>
        )}
        <ConfirmDialog
          open={!!deleteId}
          onClose={() => setDeleteId(null)}
          onConfirm={confirmDelete}
          title="Remove this item from your Wishlist?"
          description="If you remove it now, you might miss out later. Keeping it saved makes it easy to find and purchase anytime."
          confirmText="Yes, Remove"
          cancelText="Move to Cart"
          imagePath={ConfirmIcon}
        />
        <CouponsDialog
          open={openCoupons}
          onOpenChange={setOpenCoupons}
          promoInput={promoInput}
          onPromoInputChange={setPromoInput}
          onApply={(code, type) => void handleApplyPromo(code, type)}
          onRemove={() => void handleRemovePromo()}
          couponsLoading={couponsLoading}
          couponsError={couponsError}
          applicableCoupons={applicableCoupons}
          appliedCoupon={appliedCoupon}
          appliedVoucherCode={appliedVoucherCode}
          isCouponBusy={isCouponBusy}
          itemsCount={items.length}
          isCouponAppliedOnCard={isCouponAppliedOnCard}
          isCouponPendingOnCard={isCouponPendingOnCard}
        />
      </main>

      <footer className="w-full  mx-auto border-x-0 sm:border-x border-t border-[#ECECEC] px-3 sm:px-5 py-3 sm:py-2 sm:min-h-[32px]">
        <div className="max-w-[1180px] mx-auto flex justify-between gap-2 text-[14px]  text-[#5E5E5E]">
          <span className="text-[14px] text-[#111111]">
            Copyright © 2025 - All Rights Reserved
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2">
            <button
              type="button"
              className="hover:underline text-[14px] text-[#111111]"
            >
              Terms &amp; Conditions
            </button>
            <span className="hidden sm:inline" aria-hidden>
              |
            </span>
            <button
              type="button"
              className="hover:underline text-[14px] text-[#111111]"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default Cart;
