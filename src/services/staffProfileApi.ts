// staffProfileApi.ts — a staff member's own record (profile page, dashboard).
import { api } from "@/lib/api";

export type MyTill = {
  id: string;
  businessDay: string;
  openedAt: string;
  closedAt: string | null;
  openingFloatKobo: number;
  sales: number;
  salesKobo: number;
  cashDifferenceKobo: number | null;
  posDifferenceKobo: number | null;
  note: string | null;
};

export type StaffSummary = {
  tills: MyTill[];
  last30Days: { tillsClosed: number; unbalanced: number; shortKobo: number; overKobo: number; sales: number; salesKobo: number };
  today: { sales: number; salesKobo: number };
  shortages: Array<{ businessDay: string; shortKobo: number; note: string | null }>;
  openTill: { id: string; businessDay: string; openedAt: string } | null;
  recentActivity: Array<{ action: string; resourceType: string; at: string }>;
};

export async function fetchMySummary(): Promise<StaffSummary> {
  return (await api<{ data: StaffSummary }>("/admin/me/summary")).data;
}

const ACTIONS: Record<string, string> = {
  "store_sale.create": "Recorded an in-store sale",
  "store_sale.receipt_emailed": "Emailed a receipt",
  "till.open": "Opened a till",
  "till.close": "Closed a till",
  "pos_terminal.create": "Added a POS terminal",
  "pos_terminal.update": "Changed a POS terminal",
  "pos_terminal.check": "Checked a POS slip",
  "inventory.adjusted": "Corrected stock",
  "inventory.received": "Received stock",
  "stock_flag.resolve": "Recounted an item",
  "variant.supplier_barcode": "Linked a supplier barcode",
  "product.costs": "Changed cost prices",
  "product.created": "Added a product",
  "product.updated": "Edited a product",
  "product.images_replaced": "Changed product photos",
  "product.options_changed": "Changed colours or sizes",
  "product.variant_prices_updated": "Changed prices",
  "product.discount_set": "Put a product on sale",
  "product.discount_ended": "Ended a sale",
  "category.created": "Added a category",
  "category.updated": "Edited a category",
  "order.accepted": "Accepted an order",
  "order.cancelled": "Cancelled an order",
  "order.on_its_way": "Sent an order out",
  "order.delivered": "Marked an order delivered",
  "order.cod_collected": "Recorded cash on delivery",
  "order_problem.resolved": "Resolved an order problem",
  "bank_transfer.approved": "Approved a bank transfer",
  "bank_transfer.first_approval": "Gave a first approval",
  "bank_transfer.rejected": "Rejected a bank transfer",
  "refund.requested": "Started a refund",
  "refund.approved": "Approved a refund",
  "refund.bank_paid": "Recorded a bank refund",
  "refund.cancelled": "Cancelled a refund",
  "review.moderated": "Moderated a review",
  "customer_message.created": "Sent a message to customers",
  "customer_message.cancelled": "Cancelled a message",
  "delivery_zone.rate_updated": "Changed a delivery fee",
  "platform_setting.updated": "Changed a setting",
};

/** "inventory.received" → "Received stock" (or a readable fallback). */
export function activityLabel(action: string): string {
  if (ACTIONS[action]) return ACTIONS[action]!;
  const words = action.replace(/[._]/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
