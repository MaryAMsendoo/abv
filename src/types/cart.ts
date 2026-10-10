export type CartItem = {
  key: string;
  productId: string;
  quantity: number;
  variants: Record<string, string>;
};
