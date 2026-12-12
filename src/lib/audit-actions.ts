// audit-actions.ts — plain words for the actions in the staff audit log
// (admin_audit_log), used on profiles ("My recent activity") and Settings →
// Audit log. Unknown actions fall back to readable text.

export const ACTIONS: Record<string, string> = {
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
  "expense.recorded": "Recorded an expense",
  "expense.removed": "Removed an expense",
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
  "till.review": "Accepted a short till",
  "stock_request.create": "Asked to lower stock",
  "stock_request.approved": "Approved a stock reduction",
  "stock_request.rejected": "Rejected a stock reduction",
  "stock_count.saved": "Saved a stock count",
  "staff.initial_admin_bootstrapped": "Set up the first Super Admin",
};

/** "inventory.received" → "Received stock" (or a readable fallback). */
export function activityLabel(action: string): string {
  if (ACTIONS[action]) return ACTIONS[action]!;
  const words = action.replace(/[._]/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
