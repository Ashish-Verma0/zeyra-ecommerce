export type SaleorCheckoutError = {
  field?: string | null;
  message?: string;
  code?: string;
};

export const CHECKOUT_EXPIRED_MESSAGE =
  "Your cart session expired. This usually happens after an order is placed. Please add items to your cart again.";

export function isCheckoutNotFound(errors?: SaleorCheckoutError[] | null): boolean {
  if (!errors?.length) return false;
  return errors.some(
    (e) =>
      e.code === "NOT_FOUND" &&
      (e.field === "id" || e.field === "checkout" || e.field == null),
  );
}

export function checkoutNotFoundMessage(errors?: SaleorCheckoutError[] | null): string {
  if (errors?.some((e) => e.message?.includes("Couldn't resolve to a node"))) {
    return CHECKOUT_EXPIRED_MESSAGE;
  }
  return errors?.[0]?.message || CHECKOUT_EXPIRED_MESSAGE;
}

/** Saleor shipping race / corrupt checkout — create a new checkout and restore lines. */
export function isCheckoutShippingRaceError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();
  return (
    lower.includes("unique_for_checkout") ||
    lower.includes("duplicate key value violates unique constraint")
  );
}

export function isCheckoutRecoverableError(error: unknown): boolean {
  if (isCheckoutShippingRaceError(error)) return true;
  const message = error instanceof Error ? error.message : String(error);
  return (
    message === CHECKOUT_EXPIRED_MESSAGE ||
    message.includes("Couldn't resolve to a node")
  );
}
