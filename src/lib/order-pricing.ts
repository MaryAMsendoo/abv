import type { CartItem } from "@/types/cart";
import { products } from "@/data/products";

export const SAMPLE_DELIVERY_FEE = 2500;

export function calculateSubtotal(items: CartItem[]) {
  return items.reduce((subtotal, item) => {
    if (item.priceKobo !== undefined) {
      return subtotal + (item.priceKobo / 100) * item.quantity;
    }

    const product = products.find((entry) => entry.id === item.productId);

    if (!product) {
      throw new Error(`Cannot calculate a total for unknown product "${item.productId}".`);
    }

    return subtotal + product.price * item.quantity;
  }, 0);
}
