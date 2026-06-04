import type { SavedPaymentMethod } from "@/types/payment";

const CARD_BACKGROUNDS = [
  "bg-[linear-gradient(to_right,#000312,#242C55)]",
  "bg-[linear-gradient(to_right,#253939,#070B0B)]",
  "bg-[linear-gradient(to_right,#3B1550,#2A0F39)]",
];

export type PaymentCardView = {
  id: string;
  cardHolder: string;
  last4: string;
  expiry: string;
  active: boolean;
  bank: string;
  type: "Credit" | "Debit" | "Bank";
  bg: string;
  method: SavedPaymentMethod;
  isPrimary: boolean;
};

export function savedMethodToCardView(method: SavedPaymentMethod, index: number): PaymentCardView {
  const isBank = method.type === "bank";
  const last4 =
    method.cardLast4 ??
    method.subtitle.match(/(\d{4})\s*$/)?.[1] ??
    method.subtitle.match(/(\d{4})/)?.[1] ??
    "0000";

  return {
    id: method.id,
    cardHolder: method.title,
    last4,
    expiry: isBank ? "" : method.expiry || "—",
    active: method.isActive !== false,
    bank: isBank ? (method.bankName === "business" ? "Business Account" : "Bank Account") : method.title,
    type: isBank ? "Bank" : "Credit",
    bg: CARD_BACKGROUNDS[index % CARD_BACKGROUNDS.length],
    method,
    isPrimary: method.isPrimary,
  };
}
