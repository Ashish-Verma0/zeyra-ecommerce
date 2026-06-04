import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import {
  ORDER_SUMMARY_STORAGE_KEY,
  resolveOrderDisplayTotals,
  type CheckoutSummary,
} from "@/utils/checkoutSummary";
import {
  estimateDeliveryDate,
  formatDisplayDate,
  formatOrderDisplayId,
  formatSnapshotAddress,
  readOrderSnapshot,
} from "@/utils/orderSnapshot";
import type { OrderSnapshot } from "@/types/order";
import type { CartItem } from "@/contexts/CartContext";
import ZeyraLogo from "../assets/zeyra-logo-white-cart.svg";
import OrderSuccessIcon from "../assets/order-success.svg";
import OrderIcon from "../assets/order-icon.svg";

const OrderSuccess = () => {
  const { isAuthenticated } = useAuth();
  const snapshot = useMemo<OrderSnapshot | null>(() => readOrderSnapshot(), []);

  const summary = useMemo<CheckoutSummary | null>(() => {
    if (snapshot?.summary) return snapshot.summary;
    try {
      const raw = sessionStorage.getItem(ORDER_SUMMARY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CheckoutSummary) : null;
    } catch {
      return null;
    }
  }, [snapshot]);

  const items: CartItem[] = snapshot?.items ?? [];
  const currency = summary?.currency ?? items[0]?.currency ?? "USD";

  const formatPrice = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);

  const itemsSubtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  );

  const {
    totalMrp,
    discountOnMrp,
    couponDiscount,
    shipping,
    tax,
    platformFee,
    orderTotal: netPayable,
  } = useMemo(
    () => resolveOrderDisplayTotals(summary, itemsSubtotal),
    [summary, itemsSubtotal],
  );

  const orderId = snapshot?.orderNumber
    ? formatOrderDisplayId(snapshot.orderNumber)
    : "—";
  const placedAt = snapshot?.placedAt ? formatDisplayDate(snapshot.placedAt) : "—";
  const estDelivery = snapshot?.placedAt ? estimateDeliveryDate(snapshot.placedAt) : "—";
  const email = snapshot?.email ?? "your email";
  const address = snapshot?.address;
  const paymentLabel = snapshot?.paymentLabel ?? "Online payment";
  const paymentStatus = snapshot?.paymentStatus ?? "PAID";
  const orderDetailPath = snapshot?.orderNumber
    ? `/orders/${encodeURIComponent(formatOrderDisplayId(snapshot.orderNumber))}`
    : null;

  const orderStatusText =
    paymentStatus.toUpperCase() === "PAID" ||
    paymentStatus.toUpperCase() === "FULLY_CHARGED" ||
    paymentStatus.toUpperCase() === "AUTHORIZED"
      ? "Processing"
      : "Payment Pending";

  return (
    <div className="min-h-screen bg-white text-[#171717]">
      <header className="min-h-[52px] border-b border-[#ECECEC] px-4 md:px-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between py-3 sm:py-0">
        <img src={ZeyraLogo} alt="Zeyra" className="h-8 w-auto" />
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          {orderDetailPath ? (
            <Link to={orderDetailPath} className="w-full sm:w-auto">
              <Button className="w-full h-[40px] text-[14px] font-bold px-3 rounded-[7px] bg-[#4B1668] text-white">
                View Order Details
              </Button>
            </Link>
          ) : null}
          {isAuthenticated ? (
            <Link to="/account" className="w-full sm:w-auto">
              <Button className="w-full h-[40px] text-[14px] font-bold px-3 rounded-[7px] bg-[#ECE8EF] text-[#2B2B2B]">
                My Orders
              </Button>
            </Link>
          ) : null}
          <Link to="/" className="w-full sm:w-auto">
            <Button
              className={`w-full h-[40px] text-[14px] font-bold px-3 rounded-[7px] ${
                orderDetailPath ? "bg-[#ECE8EF] text-[#2B2B2B]" : "bg-[#4B1668] text-white"
              }`}
            >
              Continue Shopping
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-[1180px] mx-auto min-h-[calc(100vh-84px)] px-4 sm:px-5 py-6">
        <div className="flex flex-col items-center text-center px-2">
          <img src={OrderSuccessIcon} alt="" className="w-16 h-16 sm:w-20 sm:h-20" />
          <h2 className="text-[22px] sm:text-[24px] font-bold mt-3 leading-none">
            Thank you for the order!
          </h2>
          <p className="text-[14px] text-[#111111] mt-2">
            Your order has been received and is being processed.
          </p>
          <p className="text-[14px] text-[#111111] mt-1 break-all">
            Order confirmation sent to {email}
          </p>
        </div>

        <div className="mt-5 border border-[#E8E8E8] rounded-[10px] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#ECECEC] flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-3 min-w-0">
              <img src={OrderIcon} alt="" className="shrink-0 w-8 h-8" />
              <div className="min-w-0">
                <p className="text-[15px] sm:text-[16px] font-bold break-all">Order ID: {orderId}</p>
                <p className="text-[13px] sm:text-[14px] text-[#6E6E6E] mt-1">
                  Order Placed: {placedAt}{" "}
                  <span className="hidden sm:inline">|</span>{" "}
                  <span className="font-medium text-[#3B1550] block sm:inline mt-0.5 sm:mt-0">
                    Status: {orderStatusText}
                  </span>
                  <span className="hidden sm:inline"> | </span>
                  <span className="text-[#B4106F] block sm:inline mt-0.5 sm:mt-0">
                    Est. Delivery: {estDelivery}
                  </span>
                </p>
              </div>
            </div>
            <div className="text-left lg:text-right shrink-0">
              <p className="text-[15px] sm:text-[16px] font-semibold">
                Order Total: {formatPrice(netPayable)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-b border-[#ECECEC]">
            <div className="px-4 py-3 border-b md:border-b-0 md:border-r border-[#ECECEC]">
              <p className="text-[14px] font-bold">Ship to</p>
              {address ? (
                <>
                  <p className="text-[14px] mt-1 font-semibold">{address.name}</p>
                  <p className="text-[14px] text-[#6E6E6E] mt-1 whitespace-pre-line">
                    {formatSnapshotAddress(address)}
                  </p>
                  {address.phone ? (
                    <p className="text-[14px] text-[#6E6E6E] mt-1">
                      Mobile: <strong>{address.phone}</strong>
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="text-[14px] text-[#6E6E6E] mt-1">Address not available</p>
              )}
            </div>
            <div className="px-4 py-3 border-b lg:border-b-0 lg:border-r border-[#ECECEC]">
              <p className="text-[14px] font-semibold">Payment method</p>
              <p className="text-[14px] mt-1 break-words">{paymentLabel}</p>
              <p className="text-[14px] text-[#6E6E6E] mt-1">Status: {paymentStatus}</p>
            </div>
            <div className="px-4 py-3">
              <p className="text-[14px] font-semibold">Order Summary</p>
              <div className="space-y-1 mt-1 text-[14px]">
                <div className="flex justify-between gap-2">
                  <span>Total MRP</span>
                  <span>{formatPrice(totalMrp)}</span>
                </div>
                {discountOnMrp > 0 && (
                  <div className="flex justify-between gap-2">
                    <span>Discount on MRP</span>
                    <span className="text-[#D44]">-{formatPrice(discountOnMrp)}</span>
                  </div>
                )}
                {couponDiscount > 0 && (
                  <div className="flex justify-between gap-2">
                    <span>Coupon Discount</span>
                    <span className="text-[#D44]">-{formatPrice(couponDiscount)}</span>
                  </div>
                )}
                {shipping > 0 && (
                  <div className="flex justify-between gap-2">
                    <span>Shipping</span>
                    <span>{formatPrice(shipping)}</span>
                  </div>
                )}
                {tax > 0 && (
                  <div className="flex justify-between gap-2">
                    <span>Tax</span>
                    <span>{formatPrice(tax)}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span>Platform Fee</span>
                  <span>{formatPrice(platformFee)}</span>
                </div>
                <div className="flex justify-between gap-2 font-semibold">
                  <span>Net Payable</span>
                  <span>{formatPrice(netPayable)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 sm:p-4 space-y-2">
            {items.length === 0 ? (
              <p className="text-center text-[14px] text-[#666] py-6">No line items to display.</p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="shadow-[0px_1px_3px_0px_#00000026] p-3 sm:p-4 border border-[#ECECEC] rounded-[10px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-[56px] h-[56px] object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-[12px] text-[#6E6E6E]">
                        {/laptop/i.test(item.name) ? "Laptop" : "Smart Lock"}
                      </p>
                      <p className="text-[16px] sm:text-[18px] font-semibold line-clamp-2">
                        {item.name}
                      </p>
                      <p className="text-[13px] sm:text-[14px] text-[#666] mt-1">
                        Model: {item.variantName || "—"} · Qty: {item.quantity}
                      </p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-[16px] font-semibold">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      <footer className="w-full mx-auto border-x-0 sm:border-x border-t border-[#ECECEC] px-3 sm:px-5 py-3 sm:py-2 sm:min-h-[32px]">
        <div className="max-w-[1180px] mx-auto flex flex-col sm:flex-row justify-between gap-2 text-[14px] text-[#5E5E5E]">
          <span>Copyright © 2025 - All Rights Reserved</span>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button type="button" className="hover:underline text-[#111111]">
              Terms &amp; Conditions
            </button>
            <span className="hidden sm:inline" aria-hidden>
              |
            </span>
            <button type="button" className="hover:underline text-[#111111]">
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default OrderSuccess;

