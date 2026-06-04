export type AccountTabId =
  | "orders"
  | "wishlist"
  | "addresses"
  | "reviews"
  | "payments"
  | "settings"
  | "delete";

const ACCOUNT_TAB_IDS: AccountTabId[] = [
  "orders",
  "wishlist",
  "addresses",
  "reviews",
  "payments",
  "settings",
  "delete",
];

export function parseAccountTabId(value: string | null): AccountTabId {
  if (value && ACCOUNT_TAB_IDS.includes(value as AccountTabId)) {
    return value as AccountTabId;
  }
  return "orders";
}

export const accountTabTitle: Record<AccountTabId, string> = {
  orders: "My Orders",
  wishlist: "My Wishlist",
  addresses: "My Addresses",
  reviews: "My Reviews",
  payments: "Payment Options",
  settings: "Account Settings",
  delete: "Delete Account",
};
