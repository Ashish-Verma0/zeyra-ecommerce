import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CheckCircle2,
  ChevronRight,
  Circle,
  ExternalLink,
  Package,
} from "lucide-react";
import Header from "@/components/Header";
import CartPageSkeleton from "@/components/cart/CartPageSkeleton";
import { useOrderDetail } from "@/hooks/useOrderDetail";
import { useAuth } from "@/hooks/useAuth";
import { orderStatusClassName, orderStatusLabel } from "@/utils/orderStatusDisplay";
import type { OrderTimelineStepView } from "@/types/order";

function groupTimelineByDay(steps: OrderTimelineStepView[]) {
  const groups: Array<{ dayLabel: string; items: OrderTimelineStepView[] }> = [];

  for (const step of steps) {
    const current = groups[groups.length - 1];
    if (!current || current.dayLabel !== step.dayLabel) {
      groups.push({ dayLabel: step.dayLabel, items: [step] });
      continue;
    }
    current.items.push(step);
  }

  return groups;
}

const footerWrap = "mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8";

const OrderDetail = () => {
  const { orderRef } = useParams<{ orderRef: string }>();
  const { isAuthenticated } = useAuth();
  const { order, isLoading, isError, error } = useOrderDetail(orderRef);

  const timelineGroups = useMemo(
    () => groupTimelineByDay(order?.timeline ?? []),
    [order?.timeline],
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <div className="w-full bg-[#2D1347] pb-24">
          <Header />
        </div>
        <div className="-mt-16">
          <div className="rounded-t-[24px] bg-white px-4 py-6">
            <div className="mx-auto max-w-[1200px]">
              <CartPageSkeleton />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="min-h-screen bg-white font-['Helvetica',Arial,sans-serif] text-[#111111]">
        <div className="w-full bg-[#2D1347] pb-24">
          <Header />
          <div className={footerWrap}>
            <div className="pb-2 pt-20 sm:pt-24">
              <h1 className="text-[28px] font-bold text-white sm:text-[36px]">My Orders</h1>
            </div>
          </div>
        </div>
        <div className="-mt-16 rounded-t-[24px] bg-white px-4 py-10">
          <div className="mx-auto max-w-[1200px] rounded-[16px] border border-[#E7E7E7] p-6 text-center">
            <p className="text-[16px] text-[#414141]">
              {error instanceof Error ? error.message : "Could not load order details."}
            </p>
            <Link
              to={isAuthenticated ? "/account" : "/"}
              className="mt-4 inline-flex items-center rounded-[10px] bg-[#3B1550] px-4 py-2 text-[14px] font-bold text-white"
            >
              {isAuthenticated ? "Back to My Orders" : "Back to Home"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-['Helvetica',Arial,sans-serif] text-[#111111]">
      <div className="w-full bg-[#2D1347] pb-24">
        <Header />
        <div className={footerWrap}>
          <div className="flex flex-wrap items-center gap-2 pb-2 pt-20 text-white sm:pt-24">
            <Link
              to={isAuthenticated ? "/account" : "/"}
              className="text-[28px] font-bold sm:text-[36px]"
            >
              {isAuthenticated ? "My Orders" : "Home"}
            </Link>
            <ChevronRight className="h-6 w-6 sm:h-7 sm:w-7" />
            <span className="text-[28px] font-normal sm:text-[36px]">{order.id}</span>
          </div>
        </div>
      </div>

      <div className="-mt-16 w-full overflow-hidden rounded-t-[24px] border-t border-[#E5E7EB] bg-white pb-10">
        <div className={footerWrap}>
          <div className="py-6">
            <article className="overflow-hidden rounded-[20px] border border-[#E7E7E7] bg-white shadow-sm">
              <div className="flex flex-col gap-4 border-b border-[#ECECEC] px-4 py-4 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex min-w-0 gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F3EDF7] text-[#3B1550]">
                    <Package className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-[#111111]">Order ID: {order.id}</p>
                    <p className="mt-1 text-[12px] text-[#707076]">
                      Order Placed: {order.placed} <span className="px-1">|</span>{" "}
                      <span className={orderStatusClassName(order.status)}>
                        {orderStatusLabel(order.status)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="text-left lg:text-right">
                  <p className="text-[14px] font-bold text-[#111111]">Order Total: {order.total}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[12px] text-[#6E5F75] lg:justify-end">
                    {order.trackingId && <span>Track Order</span>}
                    {order.invoiceUrl ? (
                      <a
                        href={order.invoiceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 underline underline-offset-2"
                      >
                        Download Invoice
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 border-b border-[#ECECEC] lg:grid-cols-3">
                <section className="border-b border-[#ECECEC] px-4 py-4 sm:px-6 lg:border-b-0 lg:border-r">
                  <h2 className="text-[12px] font-bold text-[#111111]">Ship to</h2>
                  {order.shippingAddress ? (
                    <div className="mt-2 text-[12px] text-[#707076]">
                      <p className="font-medium text-[#111111]">{order.shippingAddress.name}</p>
                      <p className="mt-1">{order.shippingAddress.line1}</p>
                      {order.shippingAddress.line2 ? <p>{order.shippingAddress.line2}</p> : null}
                      <p>
                        {[
                          order.shippingAddress.city,
                          order.shippingAddress.state,
                          order.shippingAddress.postalCode,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                      <p>{order.shippingAddress.country}</p>
                      {order.shippingAddress.phone ? (
                        <p className="mt-1">
                          Mobile: <span className="font-medium">{order.shippingAddress.phone}</span>
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-2 text-[12px] text-[#707076]">Address not available</p>
                  )}
                </section>

                <section className="border-b border-[#ECECEC] px-4 py-4 sm:px-6 lg:border-b-0 lg:border-r">
                  <h2 className="text-[12px] font-bold text-[#111111]">Payment method</h2>
                  <p className="mt-2 text-[12px] text-[#707076]">{order.paymentMethod}</p>
                  <p className="mt-1 text-[12px] text-[#707076]">
                    Status: <span className="font-medium text-[#111111]">{order.paymentStatus}</span>
                  </p>
                </section>

                <section className="px-4 py-4 sm:px-6">
                  <h2 className="text-[12px] font-bold text-[#111111]">Order Summary</h2>
                  <div className="mt-2 space-y-1 text-[12px] text-[#414141]">
                    <SummaryRow label="Total MRP" value={order.summary.totalMrp} />
                    <SummaryRow
                      label="Discount on MRP"
                      value={order.summary.discountOnMrp}
                      negative
                    />
                    <SummaryRow
                      label="Coupon Discount"
                      value={order.summary.couponDiscount}
                      negative
                    />
                    <SummaryRow label="Tax" value={order.summary.tax} />
                    <SummaryRow label="Shipping" value={order.summary.shipping} />
                    <SummaryRow label="Platform Fee" value={order.summary.platformFee} />
                    <div className="flex items-center justify-between gap-4 pt-1 font-bold text-[#111111]">
                      <span>Net Payable</span>
                      <span>{order.summary.netPayable}</span>
                    </div>
                  </div>
                </section>
              </div>

              <div className="space-y-3 px-4 py-4 sm:px-6">
                {order.lines.map((line) => (
                  <div
                    key={line.id}
                    className="flex flex-col gap-4 rounded-[14px] border border-[#E7E7E7] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 gap-3">
                      {line.image ? (
                        <img
                          src={line.image}
                          alt={line.name}
                          className="h-[72px] w-[72px] shrink-0 rounded-[8px] object-contain"
                        />
                      ) : (
                        <div className="h-[72px] w-[72px] shrink-0 rounded-[8px] bg-[#F5F5F5]" />
                      )}

                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#3B1550]">
                          {line.category}
                        </p>
                        <p className="mt-1 text-[16px] font-bold leading-snug text-[#111111]">
                          {line.name}
                        </p>
                        <p className="mt-1 text-[12px] text-[#707076]">
                          Model: {line.model} <span className="px-1">|</span> Color: {line.color}
                        </p>
                        <p className="mt-1 text-[12px] text-[#707076]">
                          Qty: {line.quantity}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-baseline gap-2 text-left sm:text-right">
                      <span className="text-[16px] font-bold text-[#3B1550]">{line.price}</span>
                      {line.wasPrice !== line.price ? (
                        <span className="text-[12px] text-[#A0A0A0] line-through">
                          {line.wasPrice}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#ECECEC] px-4 py-5 sm:px-6">
                <div className="mb-4 flex flex-wrap items-center gap-2 text-[12px] text-[#111111]">
                  <span className="font-bold">Track Order</span>
                  <span className="text-[#707076]">
                    {order.trackingId ? `(Tracking ID: ${order.trackingId})` : "(Tracking pending)"}
                  </span>
                </div>

                <div className="space-y-6">
                  {timelineGroups.map((group) => (
                    <section key={group.dayLabel}>
                      <p className="mb-3 text-[11px] font-bold text-[#6E5F75]">{group.dayLabel}</p>
                      <div className="space-y-4">
                        {group.items.map((item) => (
                          <div
                            key={item.key}
                            className="grid grid-cols-[28px_88px_minmax(0,180px)_minmax(0,1fr)] items-start gap-3"
                          >
                            <div className="flex justify-center pt-0.5">
                              {item.completed ? (
                                <CheckCircle2 className="h-4 w-4 text-[#7C3AED]" />
                              ) : (
                                <Circle className="h-4 w-4 text-[#D0D0D0]" />
                              )}
                            </div>
                            <div className="text-[11px] text-[#707076]">{item.timeLabel}</div>
                            <div
                              className={`text-[12px] font-bold ${
                                item.completed ? "text-[#3B1550]" : "text-[#9A9A9A]"
                              }`}
                            >
                              {item.title}
                            </div>
                            <div className="text-[12px] text-[#414141]">{item.description}</div>
                          </div>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>

      <footer className="w-full border-t border-[#E7E7E7] bg-white">
        <div
          className={`${footerWrap} flex flex-col items-stretch justify-between gap-3 py-4 text-left text-[12px] font-normal text-[#707076] sm:flex-row sm:items-center sm:text-[14px]`}
        >
          <p>Copyright © 2025 - All Rights Reserved</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:justify-end">
            <button type="button" className="border-0 bg-transparent p-0 text-inherit">
              Terms &amp; Conditions
            </button>
            <span>|</span>
            <button type="button" className="border-0 bg-transparent p-0 text-inherit">
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

const SummaryRow = ({
  label,
  value,
  negative = false,
}: {
  label: string;
  value: string | null;
  negative?: boolean;
}) => {
  if (!value) return null;
  return (
    <div className="flex items-center justify-between gap-4">
      <span>{label}</span>
      <span className={negative ? "text-[#D44]" : ""}>{negative ? `-${value}` : value}</span>
    </div>
  );
};

export default OrderDetail;
