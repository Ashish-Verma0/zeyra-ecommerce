import type { AddressListItem } from "@/types/address";
import type { OrderSnapshot, OrderSnapshotAddress } from "@/types/order";
import type { CartItem } from "@/contexts/CartContext";
import type { CheckoutSummary } from "@/utils/checkoutSummary";
import type { CartPaymentListItem } from "@/components/CartPaymentSection";
import type { PaymentGatewayOption, SavedPaymentMethod } from "@/types/payment";

export function formatSavedPaymentLabel(method: SavedPaymentMethod): string {
  return `${method.title} · ${method.subtitle}`;
}

export const ORDER_SNAPSHOT_STORAGE_KEY = "zeyra_order_snapshot";
export const GUEST_ORDERS_STORAGE_KEY = "zeyra_guest_orders";

export function normalizeOrderRef(orderRef: string): string {
  const trimmed = orderRef.trim();
  return trimmed.toUpperCase().startsWith("ZY-") ? trimmed.slice(3) : trimmed;
}

export function snapshotMatchesOrderRef(snapshot: OrderSnapshot, orderRef: string): boolean {
  const trimmed = orderRef.trim();
  const normalized = normalizeOrderRef(trimmed);
  const displayId = formatOrderDisplayId(snapshot.orderNumber);
  return (
    snapshot.orderId === trimmed ||
    snapshot.orderId === normalized ||
    snapshot.orderNumber === trimmed ||
    snapshot.orderNumber === normalized ||
    displayId === trimmed ||
    displayId === formatOrderDisplayId(normalized)
  );
}

export function formatOrderDisplayId(orderNumber: string | number): string {
  const raw = String(orderNumber).trim();
  if (raw.toUpperCase().startsWith("ZY-")) return raw;
  return `ZY-${raw}`;
}

export function addressListItemToSnapshot(addr: AddressListItem): OrderSnapshotAddress {
  const fd = addr.formData;
  return {
    name: fd.name,
    line1: fd.address1,
    line2: fd.address2 || undefined,
    city: fd.city,
    state: fd.state,
    postalCode: fd.pincode,
    country: fd.country,
    phone: `${fd.countryCode} ${fd.mobile}`.trim(),
  };
}

export function resolvePaymentLabel(
  selectedPaymentId: string,
  savedMethods: SavedPaymentMethod[],
  gateways: PaymentGatewayOption[],
  listItems?: CartPaymentListItem[],
): string {
  if (!selectedPaymentId) return "Online payment";
  if (selectedPaymentId.startsWith("gateway-")) {
    const gatewayId = selectedPaymentId.slice("gateway-".length);
    return gateways.find((g) => g.id === gatewayId)?.name ?? "Online payment";
  }
  const saved = savedMethods.find((m) => m.id === selectedPaymentId);
  if (saved) return formatSavedPaymentLabel(saved);
  const item = listItems?.find((m) => m.id === selectedPaymentId);
  return item ? `${item.title} · ${item.subtitle}` : "Saved payment method";
}

export function buildOrderSnapshot(input: {
  orderId: string;
  orderNumber: string;
  email?: string | null;
  address: AddressListItem | null;
  items: CartItem[];
  summary: CheckoutSummary;
  paymentLabel: string;
  paymentStatus?: string | null;
}): OrderSnapshot {
  const fallbackAddress: OrderSnapshotAddress = {
    name: "—",
    line1: "—",
    city: "",
    state: "",
    postalCode: "",
    country: "",
    phone: "",
  };

  return {
    orderId: input.orderId,
    orderNumber: String(input.orderNumber),
    email: input.email ?? null,
    placedAt: new Date().toISOString(),
    paymentLabel: input.paymentLabel,
    paymentStatus: input.paymentStatus ?? "PENDING",
    address: input.address ? addressListItemToSnapshot(input.address) : fallbackAddress,
    items: input.items,
    summary: input.summary,
  };
}

export function readOrderSnapshot(): OrderSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(ORDER_SNAPSHOT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OrderSnapshot) : null;
  } catch {
    return null;
  }
}

export function readGuestOrderSnapshots(): OrderSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_ORDERS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as OrderSnapshot[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function findOrderSnapshotByRef(orderRef: string): OrderSnapshot | null {
  const session = readOrderSnapshot();
  if (session && snapshotMatchesOrderRef(session, orderRef)) return session;
  return readGuestOrderSnapshots().find((s) => snapshotMatchesOrderRef(s, orderRef)) ?? null;
}

export function saveOrderSnapshot(snapshot: OrderSnapshot): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(ORDER_SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
  try {
    const existing = readGuestOrderSnapshots().filter(
      (item) => item.orderNumber !== snapshot.orderNumber && item.orderId !== snapshot.orderId,
    );
    localStorage.setItem(
      GUEST_ORDERS_STORAGE_KEY,
      JSON.stringify([snapshot, ...existing].slice(0, 20)),
    );
  } catch {
    /* optional guest history */
  }
}

export function formatSnapshotAddress(addr: OrderSnapshotAddress): string {
  return [
    addr.line1,
    addr.line2,
    [addr.city, addr.state, addr.postalCode].filter(Boolean).join(", "),
    addr.country,
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatDisplayDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function estimateDeliveryDate(iso: string): string {
  try {
    const d = new Date(iso);
    d.setDate(d.getDate() + 7);
    return formatDisplayDate(d.toISOString());
  } catch {
    return "—";
  }
}
