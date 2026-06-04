export interface WishlistItem {
  id: string;
  productId: string;
  variantId: string | null;
  variantName: string | null;
  color: string | null;
  name: string;
  image: string;
  price: number;
  currency: string;
  quantity: number;
  sku?: string;
}
