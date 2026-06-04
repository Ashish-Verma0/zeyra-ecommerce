import type { CheckoutLineNode } from "@/utils/checkoutMapper";

export type CheckoutLineDisplayPrice = {
  /** Payable line total from Saleor `totalPrice.gross`. */
  lineTotal: number;
  /** Compare-at total from `undiscountedTotalPrice` when higher than payable. */
  listTotal: number | null;
};

export function getCheckoutLineDisplayPrice(line: CheckoutLineNode): CheckoutLineDisplayPrice {
  const lineTotal = line.totalPrice?.gross?.amount ?? 0;
  const undiscounted = line.undiscountedTotalPrice?.amount ?? lineTotal;
  const listTotal = undiscounted > lineTotal + 0.001 ? undiscounted : null;
  return { lineTotal, listTotal };
}

export function buildCheckoutLinePriceMap(
  lines: CheckoutLineNode[] | null | undefined,
): Map<string, CheckoutLineDisplayPrice> {
  const map = new Map<string, CheckoutLineDisplayPrice>();
  for (const line of lines ?? []) {
    map.set(line.id, getCheckoutLineDisplayPrice(line));
  }
  return map;
}
