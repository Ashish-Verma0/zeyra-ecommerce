import type { CartItem } from "@/contexts/CartContext";
import type { CheckoutSummary } from "@/utils/checkoutSummary";

export interface OrderSnapshotAddress {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

/** Saved to sessionStorage right after checkout completes. */
export interface OrderSnapshot {
  orderId: string;
  orderNumber: string;
  email: string | null;
  placedAt: string;
  paymentLabel: string;
  paymentStatus: string;
  address: OrderSnapshotAddress;
  items: CartItem[];
  summary: CheckoutSummary;
}

export type OrderLineView = {
  id: string;
  category: string;
  name: string;
  model: string;
  color: string;
  colorHex: string;
  variant: string;
  price: string;
  wasPrice: string;
  image: string;
  quantity: number;
};

export type OrderStatusView =
  | { kind: "processing"; est: string }
  | { kind: "delivery"; est: string }
  | { kind: "partial"; est: string }
  | { kind: "delivered" }
  | { kind: "cancelled" };

export type OrderListView = {
  id: string;
  saleorId: string;
  number: string;
  placed: string;
  placedIso: string;
  status: OrderStatusView;
  total: string;
  totalAmount: number;
  currency: string;
  lines: OrderLineView[];
};

export type OrderDetailAddressView = {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
};

export type OrderSummaryView = {
  totalMrp: string;
  discountOnMrp: string | null;
  couponDiscount: string | null;
  shipping: string | null;
  tax: string | null;
  platformFee: string | null;
  netPayable: string;
};

export type OrderTimelineStepView = {
  key: string;
  dayLabel: string;
  timeLabel: string;
  title: string;
  description: string;
  completed: boolean;
};

export type OrderDetailView = {
  id: string;
  saleorId: string;
  number: string;
  placed: string;
  placedIso: string;
  status: OrderStatusView;
  total: string;
  totalAmount: number;
  currency: string;
  lines: OrderLineView[];
  shippingAddress: OrderDetailAddressView | null;
  paymentMethod: string;
  paymentStatus: string;
  trackingId: string | null;
  invoiceUrl: string | null;
  summary: OrderSummaryView;
  timeline: OrderTimelineStepView[];
};
