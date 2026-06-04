import type { CartItem } from "@/contexts/CartContext";

export interface MoneyAmount {
  amount: number;
  currency: string;
}

export interface TaxedMoney {
  gross: MoneyAmount;
  net?: MoneyAmount;
  tax?: MoneyAmount;
}

export interface CheckoutLineNode {
  id: string;
  quantity: number;
  undiscountedTotalPrice?: MoneyAmount | null;
  totalPrice?: TaxedMoney | null;
  variant: {
    id: string;
    name: string;
    sku: string;
    product: {
      id: string;
      name: string;
      category?: { id: string } | null;
      thumbnail: { url: string; alt: string | null } | null;
    };
    pricing: {
      price: {
        gross: MoneyAmount;
      };
    } | null;
  };
}

export interface CheckoutShippingMethod {
  id: string;
  name: string;
  price?: MoneyAmount | null;
}

export interface PaymentGatewayNode {
  id: string;
  name: string;
  currencies: string[];
}

export interface CheckoutNode {
  id: string;
  token: string;
  email?: string | null;
  voucherCode?: string | null;
  discountName?: string | null;
  discount?: MoneyAmount | null;
  subtotalPrice?: TaxedMoney | null;
  totalPrice?: TaxedMoney | null;
  shippingAddress?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    streetAddress1?: string;
    streetAddress2?: string | null;
    city?: string;
    postalCode?: string;
    countryArea?: string;
    phone?: string | null;
    country?: { code: string } | null;
  } | null;
  billingAddress?: { id?: string; country?: { code: string } | null } | null;
  deliveryMethod?: { id: string; name?: string } | null;
  shippingMethods?: CheckoutShippingMethod[] | null;
  shippingPrice?: TaxedMoney | null;
  availablePaymentGateways?: PaymentGatewayNode[] | null;
  lines: CheckoutLineNode[];
}

export function mapCheckoutLinesToCartItems(lines: CheckoutLineNode[]): CartItem[] {
  return lines.map((line) => {
    const variant = line.variant;
    const product = variant.product;
    const lineGross = line.totalPrice?.gross;
    const unitAmount =
      line.quantity > 0 && lineGross
        ? lineGross.amount / line.quantity
        : (variant.pricing?.price?.gross?.amount ?? 0);
    const unitCurrency =
      lineGross?.currency ?? variant.pricing?.price?.gross?.currency ?? "USD";

    return {
      id: line.id,
      productId: product.id,
      categoryId: product.category?.id ?? null,
      variantId: variant.id,
      variantName: variant.name || null,
      color: null,
      name: product.name,
      image: product.thumbnail?.url || "",
      price: unitAmount,
      currency: unitCurrency,
      quantity: line.quantity,
      sku: variant.sku,
    };
  });
}

export function mapCheckoutToCartItems(checkout: CheckoutNode | null | undefined): CartItem[] {
  if (!checkout?.lines?.length) return [];
  return mapCheckoutLinesToCartItems(checkout.lines);
}
