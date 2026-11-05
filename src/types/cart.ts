export type CartItem = {
  key: string;
  productId: string;
  variantId?: string;
  quantity: number;
  variants: Record<string, string>;
  name?: string;
  slug?: string;
  image?: string;
  imageAlt?: string;
  priceKobo?: number;
  availableQuantity?: number;
};
