import type {
  OrderDetailAddressView,
  OrderDetailView,
  OrderListView,
  OrderLineView,
  OrderStatusView,
  OrderSummaryView,
  OrderTimelineStepView,
  OrderSnapshot,
} from "@/types/order";
import { formatDisplayDate, formatOrderDisplayId } from "@/utils/orderSnapshot";

type Money = {
  amount: number;
  currency: string;
};

type TaxedMoney = {
  gross?: Money | null;
  tax?: Money | null;
};

type OrderMetadata = {
  key: string;
  value: string;
};

type OrderAttribute = {
  attribute?: {
    id: string;
    name: string;
    slug: string;
    inputType: string;
  } | null;
  values?: Array<{
    id: string;
    name: string;
    slug: string;
    value?: string | null;
  }> | null;
};

export interface SaleorOrderLineNode {
  id: string;
  quantity: number;
  quantityFulfilled?: number | null;
  quantityToFulfill?: number | null;
  unitPrice?: { gross?: Money | null } | null;
  undiscountedUnitPrice?: { gross?: Money | null } | null;
  thumbnail?: { url: string } | null;
  variant?: {
    id: string;
    name: string;
    sku: string;
    attributes?: OrderAttribute[] | null;
    product?: {
      name: string;
      slug?: string | null;
      category?: { name: string } | null;
      thumbnail?: { url: string } | null;
    } | null;
  } | null;
}

type SaleorOrderAddress = {
  firstName?: string | null;
  lastName?: string | null;
  streetAddress1?: string | null;
  streetAddress2?: string | null;
  city?: string | null;
  countryArea?: string | null;
  postalCode?: string | null;
  phone?: string | null;
  country?: {
    code?: string | null;
    country?: string | null;
  } | null;
};

type SaleorFulfillmentNode = {
  trackingNumber?: string | null;
};

export interface SaleorOrderNode {
  id: string;
  number: string;
  created: string;
  status: string;
  paymentStatus?: string | null;
  discountName?: string | null;
  voucherCode?: string | null;
  shippingMethodName?: string | null;
  metadata?: OrderMetadata[] | null;
  subtotal?: TaxedMoney | null;
  shippingPrice?: TaxedMoney | null;
  total?: TaxedMoney | null;
  fulfillments?: SaleorFulfillmentNode[] | null;
  shippingAddress?: SaleorOrderAddress | null;
  lines: SaleorOrderLineNode[];
}

const formatMoney = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);

const formatEstDelivery = (created: string): string => {
  const est = new Date(created);
  est.setDate(est.getDate() + 7);
  return formatDisplayDate(est.toISOString());
};

function formatTimelineDay(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

function formatTimelineTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

function shiftIsoDays(iso: string, days: number): string {
  const date = new Date(iso);
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function lineHasPendingFulfillment(line: SaleorOrderLineNode): boolean {
  const qty = line.quantity ?? 0;
  const fulfilled = line.quantityFulfilled ?? 0;
  const toFulfill = line.quantityToFulfill ?? Math.max(0, qty - fulfilled);
  return fulfilled < qty || toFulfill > 0;
}

function allLinesFullyFulfilled(lines: SaleorOrderLineNode[]): boolean {
  if (!lines.length) return false;
  return lines.every((line) => !lineHasPendingFulfillment(line));
}

function findMetadata(
  metadata: OrderMetadata[] | null | undefined,
  keys: string[],
): string | null {
  if (!metadata?.length) return null;
  const lowered = new Set(keys.map((key) => key.toLowerCase()));
  const match = metadata.find((item) => lowered.has(item.key.toLowerCase()));
  return match?.value?.trim() || null;
}

function findNumericMetadata(
  metadata: OrderMetadata[] | null | undefined,
  keys: string[],
): number {
  const raw = findMetadata(metadata, keys);
  if (!raw) return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function findVariantAttributeValue(
  line: SaleorOrderLineNode,
  keys: string[],
): string | null {
  const lowered = new Set(keys.map((key) => key.toLowerCase()));
  const attr = line.variant?.attributes?.find((row) => {
    const slug = row.attribute?.slug?.toLowerCase();
    const name = row.attribute?.name?.toLowerCase();
    return !!slug && lowered.has(slug) || !!name && lowered.has(name);
  });
  const value = attr?.values?.[0];
  return value?.name || value?.value || null;
}

function mapAddress(address: SaleorOrderAddress | null | undefined): OrderDetailAddressView | null {
  if (!address) return null;

  const name = [address.firstName, address.lastName].filter(Boolean).join(" ").trim();

  return {
    name: name || "—",
    line1: address.streetAddress1 || "—",
    line2: address.streetAddress2 || undefined,
    city: address.city || "",
    state: address.countryArea || "",
    postalCode: address.postalCode || "",
    country: address.country?.country || address.country?.code || "",
    phone: address.phone || "",
  };
}

/** Map Saleor order + line fulfillment data to storefront status (not raw enum labels). */
export function mapSaleorOrderStatus(order: SaleorOrderNode): OrderStatusView {
  const upper = (order.status ?? "").toUpperCase();
  const est = formatEstDelivery(order.created);
  const lines = order.lines ?? [];

  if (upper === "CANCELED" || upper === "CANCELLED") {
    return { kind: "cancelled" };
  }

  const pendingLines = lines.filter(lineHasPendingFulfillment);
  const fullyFulfilled = allLinesFullyFulfilled(lines);

  if (upper === "FULFILLED" && fullyFulfilled) {
    return { kind: "delivered" };
  }

  if (upper === "PARTIALLY_FULFILLED" || (upper === "FULFILLED" && pendingLines.length > 0)) {
    return { kind: "partial", est };
  }

  if (upper === "UNFULFILLED" || upper === "UNCONFIRMED") {
    return { kind: "processing", est };
  }

  return { kind: "delivery", est };
}

function mapLine(line: SaleorOrderLineNode): OrderLineView {
  const currency =
    line.unitPrice?.gross?.currency ??
    line.undiscountedUnitPrice?.gross?.currency ??
    "USD";
  const unit = line.unitPrice?.gross?.amount ?? 0;
  const wasUnit = line.undiscountedUnitPrice?.gross?.amount ?? unit;
  const qty = line.quantity;
  const product = line.variant?.product;
  const color = findVariantAttributeValue(line, ["color", "colour"]) ?? "—";
  const colorHex =
    findVariantAttributeValue(line, ["color_hex", "colour_hex", "hex", "swatch"]) ?? "#e5e7eb";

  return {
    id: line.id,
    category: product?.category?.name ?? "Product",
    name: product?.name ?? line.variant?.name ?? "Item",
    model: line.variant?.sku ?? line.variant?.name ?? "—",
    color,
    colorHex,
    variant: line.variant?.name ?? "—",
    price: formatMoney(unit * qty, currency),
    wasPrice: formatMoney(wasUnit * qty, currency),
    image: line.thumbnail?.url ?? product?.thumbnail?.url ?? "",
    quantity: qty,
  };
}

function buildSummary(
  order: SaleorOrderNode,
  currency: string,
  snapshot?: OrderSnapshot | null,
): OrderSummaryView {
  const matchingSnapshot =
    snapshot &&
    (snapshot.orderId === order.id ||
      snapshot.orderNumber === order.number ||
      formatOrderDisplayId(snapshot.orderNumber) === formatOrderDisplayId(order.number))
      ? snapshot
      : null;

  if (matchingSnapshot?.summary) {
    const summary = matchingSnapshot.summary;
    return {
      totalMrp: formatMoney(summary.totalMrp, currency),
      discountOnMrp:
        summary.discountOnMrp > 0 ? formatMoney(summary.discountOnMrp, currency) : null,
      couponDiscount:
        summary.couponDiscount > 0 ? formatMoney(summary.couponDiscount, currency) : null,
      shipping: summary.shipping > 0 ? formatMoney(summary.shipping, currency) : null,
      tax: summary.tax > 0 ? formatMoney(summary.tax, currency) : null,
      platformFee: summary.platformFee > 0 ? formatMoney(summary.platformFee, currency) : null,
      netPayable: formatMoney(summary.netPayable, currency),
    };
  }

  const totalMrp = order.lines.reduce((sum, line) => {
    const wasUnit = line.undiscountedUnitPrice?.gross?.amount ?? line.unitPrice?.gross?.amount ?? 0;
    return sum + wasUnit * (line.quantity ?? 0);
  }, 0);

  const discountedLinesTotal = order.lines.reduce((sum, line) => {
    const unit = line.unitPrice?.gross?.amount ?? 0;
    return sum + unit * (line.quantity ?? 0);
  }, 0);

  const shipping = order.shippingPrice?.gross?.amount ?? 0;
  const tax = order.total?.tax?.amount ?? order.subtotal?.tax?.amount ?? 0;
  const platformFee = findNumericMetadata(order.metadata, [
    "platform_fee",
    "platformFee",
    "platform-fee",
  ]);
  const totalDiscountGap = Math.max(0, totalMrp - discountedLinesTotal);
  const couponDiscount = order.voucherCode ? totalDiscountGap : 0;
  const discountOnMrp = Math.max(0, totalDiscountGap - couponDiscount);
  const netPayable =
    order.total?.gross?.amount ?? discountedLinesTotal + shipping + tax + platformFee;

  return {
    totalMrp: formatMoney(totalMrp, currency),
    discountOnMrp: discountOnMrp > 0 ? formatMoney(discountOnMrp, currency) : null,
    couponDiscount: couponDiscount > 0 ? formatMoney(couponDiscount, currency) : null,
    shipping: shipping > 0 ? formatMoney(shipping, currency) : null,
    tax: tax > 0 ? formatMoney(tax, currency) : null,
    platformFee: platformFee > 0 ? formatMoney(platformFee, currency) : null,
    netPayable: formatMoney(netPayable, currency),
  };
}

function buildTimeline(order: SaleorOrderNode, status: OrderStatusView): OrderTimelineStepView[] {
  const created = order.created;
  const paymentIso = findMetadata(order.metadata, ["payment_confirmed_at", "paid_at"]) ?? created;
  const shippedIso = findMetadata(order.metadata, ["shipped_at", "shipment_date"]) ?? shiftIsoDays(created, 1);
  const destinationIso =
    findMetadata(order.metadata, ["reached_destination_at", "destination_at"]) ??
    shiftIsoDays(created, 2);
  const outForDeliveryIso =
    findMetadata(order.metadata, ["out_for_delivery_at"]) ?? shiftIsoDays(created, 3);
  const deliveredIso =
    findMetadata(order.metadata, ["delivered_at", "delivery_date"]) ?? shiftIsoDays(created, 4);

  const paid = ["PAID", "FULLY_CHARGED", "AUTHORIZED"].includes(
    (order.paymentStatus ?? "").toUpperCase(),
  );
  const shipped =
    status.kind === "partial" || status.kind === "delivery" || status.kind === "delivered";
  const reachedDestination = status.kind === "delivery" || status.kind === "delivered";
  const outForDelivery = status.kind === "delivery" || status.kind === "delivered";
  const delivered = status.kind === "delivered";

  return [
    {
      key: "placed",
      dayLabel: formatTimelineDay(created),
      timeLabel: formatTimelineTime(created),
      title: "Order Placed",
      description: "The order has been placed successfully.",
      completed: true,
    },
    {
      key: "payment",
      dayLabel: formatTimelineDay(paymentIso),
      timeLabel: formatTimelineTime(paymentIso),
      title: paid ? "Payment Confirmed" : "Payment Pending",
      description: paid
        ? "The payment for this order has been successfully confirmed."
        : "We are waiting for the payment confirmation from the gateway.",
      completed: paid,
    },
    {
      key: "shipped",
      dayLabel: formatTimelineDay(shippedIso),
      timeLabel: formatTimelineTime(shippedIso),
      title: "Order Shipped",
      description: shipped
        ? "Item has shipped from our courier facility."
        : "Shipment update will appear here once the order leaves the facility.",
      completed: shipped,
    },
    {
      key: "destination",
      dayLabel: formatTimelineDay(destinationIso),
      timeLabel: formatTimelineTime(destinationIso),
      title: "Reached Destination",
      description: reachedDestination
        ? "Item reached the destination location."
        : "Package is still in transit to the destination location.",
      completed: reachedDestination,
    },
    {
      key: "out-for-delivery",
      dayLabel: formatTimelineDay(outForDeliveryIso),
      timeLabel: formatTimelineTime(outForDeliveryIso),
      title: "Out for Delivery",
      description: outForDelivery
        ? "Item has gone out for delivery."
        : "Courier partner has not marked this package out for delivery yet.",
      completed: outForDelivery,
    },
    {
      key: "delivered",
      dayLabel: formatTimelineDay(deliveredIso),
      timeLabel: formatTimelineTime(deliveredIso),
      title: "Order Delivered",
      description: delivered
        ? "Item delivered successfully to the customer."
        : "Delivery confirmation will show here after successful delivery.",
      completed: delivered,
    },
  ];
}

export function mapSaleorOrderToListView(order: SaleorOrderNode): OrderListView {
  const currency = order.total?.gross?.currency ?? "USD";
  const totalAmount = order.total?.gross?.amount ?? 0;

  return {
    id: formatOrderDisplayId(order.number),
    saleorId: order.id,
    number: order.number,
    placed: formatDisplayDate(order.created),
    placedIso: order.created,
    status: mapSaleorOrderStatus(order),
    total: formatMoney(totalAmount, currency),
    totalAmount,
    currency,
    lines: order.lines.map(mapLine),
  };
}

export function mapSaleorOrderToDetailView(
  order: SaleorOrderNode,
  snapshot?: OrderSnapshot | null,
): OrderDetailView {
  const base = mapSaleorOrderToListView(order);
  const trackingId =
    order.fulfillments?.find((item) => item.trackingNumber?.trim())?.trackingNumber?.trim() ??
    findMetadata(order.metadata, ["tracking_id", "tracking_number", "trackingNumber"]);
  const invoiceUrl = findMetadata(order.metadata, [
    "invoice_url",
    "invoiceUrl",
    "download_invoice_url",
  ]);

  return {
    ...base,
    shippingAddress: mapAddress(order.shippingAddress),
    paymentMethod:
      snapshot?.paymentLabel ||
      findMetadata(order.metadata, ["payment_method", "paymentMethod", "payment_gateway"]) ||
      "Online payment",
    paymentStatus: snapshot?.paymentStatus || order.paymentStatus || "PENDING",
    trackingId,
    invoiceUrl,
    summary: buildSummary(order, base.currency, snapshot),
    timeline: buildTimeline(order, base.status),
  };
}

/** Guest / recent checkout — build detail view from saved snapshot when Saleor `me.orders` is unavailable. */
export function mapSnapshotToOrderDetailView(snapshot: OrderSnapshot): OrderDetailView {
  const currency = snapshot.summary.currency;
  const totalAmount = snapshot.summary.netPayable;
  const placedIso = snapshot.placedAt;
  const status: OrderStatusView = { kind: "processing", est: formatEstDelivery(placedIso) };

  const syntheticOrder: SaleorOrderNode = {
    id: snapshot.orderId,
    number: snapshot.orderNumber,
    created: placedIso,
    status: "UNFULFILLED",
    paymentStatus: snapshot.paymentStatus,
    lines: [],
    metadata: [],
  };

  const lines: OrderLineView[] = snapshot.items.map((item, index) => ({
    id: item.id || `snapshot-${index}`,
    category: "Product",
    name: item.name,
    model: item.variantName || item.sku || "—",
    color: item.color || "—",
    colorHex: "#808080",
    variant: item.variantName || "—",
    price: formatMoney(item.price * item.quantity, currency),
    wasPrice: formatMoney(item.price * item.quantity, currency),
    image: item.image,
    quantity: item.quantity,
  }));

  const addr = snapshot.address;

  return {
    id: formatOrderDisplayId(snapshot.orderNumber),
    saleorId: snapshot.orderId,
    number: snapshot.orderNumber,
    placed: formatDisplayDate(placedIso),
    placedIso,
    status,
    total: formatMoney(totalAmount, currency),
    totalAmount,
    currency,
    lines,
    shippingAddress: addr
      ? {
          name: addr.name,
          line1: addr.line1,
          line2: addr.line2,
          city: addr.city,
          state: addr.state,
          postalCode: addr.postalCode,
          country: addr.country,
          phone: addr.phone,
        }
      : null,
    paymentMethod: snapshot.paymentLabel,
    paymentStatus: snapshot.paymentStatus,
    trackingId: null,
    invoiceUrl: null,
    summary: buildSummary(syntheticOrder, currency, snapshot),
    timeline: buildTimeline(syntheticOrder, status),
  };
}
