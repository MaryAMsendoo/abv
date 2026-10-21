import type { CartItem } from "@/types/cart";

export type CheckoutDetails = {
  fullName: string;
  email: string;
  phone: string;
  streetAddress: string;
  apartment?: string;
  city: string;
  paymentMethod: "paystack" | "bank_transfer" | "card" | "cash-on-delivery";
};

export type OrderItem = CartItem & {
  name: string;
  slug: string;
  image: string;
  imageAlt: string;
  unitPrice: number;
};

export type OrderStatus =
  | "pending"
  | "accepted"
  | "processing"
  | "on_transit"
  | "delivered"
  | "cancelled"
  | "rejected";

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
  paymentStatus: "unpaid" | "pending_verification" | "paid" | "not-processed";
  paymentReceiptUrl?: string | null;
  paystackReference?: string | null;
};
