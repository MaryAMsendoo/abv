import type { CartItem } from "@/types/cart";

export type CheckoutDetails = {
  fullName: string;
  email: string;
  phone: string;
  streetAddress: string;
  apartment?: string;
  city: string;
  paymentMethod: "card" | "cash-on-delivery";
};

export type OrderItem = CartItem & {
  name: string;
  slug: string;
  image: string;
  imageAlt: string;
  unitPrice: number;
};

export type OrderStatus = "processing" | "delivered" | "cancelled";

export type MockOrder = {
  id: string;
  orderNumber: string;
  createdAt: string;
  customer?: Omit<CheckoutDetails, "paymentMethod">;
  paymentMethod: CheckoutDetails["paymentMethod"];
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  paymentStatus: "not-processed";
};
