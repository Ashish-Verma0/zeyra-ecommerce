export type SavedPaymentType = "card" | "bank" | "gateway";

export interface SavedPaymentMethod {
  id: string;
  type: SavedPaymentType;
  title: string;
  subtitle: string;
  isPrimary: boolean;
  /** false only when user chooses Deactivate from the menu; undefined = active */
  isActive?: boolean;
  expiry?: string;
  cardLast4?: string;
  cardBrand?: string;
  bankName?: string;
  gatewayId?: string;
  createdAt: string;
}

export interface PaymentGatewayOption {
  id: string;
  name: string;
  currencies: string[];
}

export interface WalletState {
  balance: number;
  currency: string;
}

export interface NewCardPaymentInput {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvv: string;
  isPrimary: boolean;
}

export interface NewBankPaymentInput {
  type: "personal" | "business";
  firstName: string;
  lastName: string;
  accountNumber: string;
  routingNumber: string;
  isPrimary: boolean;
}
