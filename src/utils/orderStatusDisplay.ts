import type { OrderStatusView } from "@/types/order";

export function orderStatusLabel(status: OrderStatusView): string {
  switch (status.kind) {
    case "processing":
      return "Processing";
    case "partial":
      return "Partially Shipped";
    case "delivery":
      return "Confirmed";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
    default:
      return "Processing";
  }
}

export function orderStatusClassName(status: OrderStatusView): string {
  switch (status.kind) {
    case "delivered":
      return "font-medium text-[#1AAE76]";
    case "cancelled":
      return "font-medium text-[#D44]";
    case "partial":
      return "font-medium text-[#C77D0A]";
    default:
      return "font-medium text-[#3B1550]";
  }
}
