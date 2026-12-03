// Plain names for the statuses stored in the system, used on every screen.

/** Staff view of an order's progress. */
const ORDER_STATUS: Record<string, string> = {
  pending: "New",
  accepted: "Preparing",
  on_transit: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

/** Customer view: what's happening with my order. */
const CUSTOMER_ORDER_STATUS: Record<string, string> = {
  pending: "Order placed",
  accepted: "Being prepared",
  on_transit: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Not accepted",
};

const PAYMENT_STATUS: Record<string, string> = {
  unpaid: "Not paid",
  // A bank transfer receipt is in; staff confirm the money arrived.
  pending_verification: "Paid, being confirmed",
  paid: "Paid",
  failed: "Payment failed",
  partially_refunded: "Partly refunded",
  refunded: "Refunded",
};

const STOCK_CHANGE: Record<string, string> = {
  receipt: "Stock added",
  adjustment: "Correction",
  reservation: "Held for an order",
  reservation_release: "Hold released",
  fulfillment: "Sold online",
  store_sale: "Sold in store",
  // Older names, kept so past history still reads well.
  release: "Hold released",
  sale: "Sold",
  return: "Returned",
};

const PAYMENT_METHOD: Record<string, string> = {
  paystack: "Paystack",
  bank_transfer: "Bank transfer",
  cash_on_delivery: "Cash on delivery",
  // A sale recorded at the shop till (cash, POS or both).
  in_store: "In-store",
};

function fallback(value: string): string {
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function orderStatusLabel(status: string): string {
  return ORDER_STATUS[status] ?? fallback(status);
}

export function customerOrderStatusLabel(status: string): string {
  return CUSTOMER_ORDER_STATUS[status] ?? fallback(status);
}

export function paymentStatusLabel(status: string): string {
  return PAYMENT_STATUS[status] ?? fallback(status);
}

export function stockChangeLabel(type: string): string {
  return STOCK_CHANGE[type] ?? fallback(type);
}

export function paymentMethodLabel(method: string): string {
  return PAYMENT_METHOD[method] ?? fallback(method);
}
