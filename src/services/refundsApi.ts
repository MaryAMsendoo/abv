import { api } from "@/lib/api";

export type RefundStatus =
  | "pending_approval"
  | "processing"
  | "awaiting_bank_payment"
  | "needs_attention"
  | "paid"
  | "failed"
  | "cancelled";

export type Refund = {
  id: string;
  orderId: string;
  orderNumber: string;
  amountKobo: number;
  reason: string;
  kind: "admin" | "automatic";
  method: "paystack" | "bank";
  status: RefundStatus;
  createdByName: string | null;
  createdById: string | null;
  approvedByName: string | null;
  bankReference: string | null;
  failureReason: string | null;
  createdAt: string;
  paidAt: string | null;
};

export type OrderRefundSummary = {
  paidKobo: number;
  paymentMethod: "paystack" | "bank_transfer" | null;
  refundableKobo: number;
  refunds: Refund[];
};

export const REFUND_STATUS: Record<RefundStatus, { label: string; tone: "warning" | "success" | "danger" | "neutral" | "brand" }> = {
  pending_approval: { label: "Waiting for approval", tone: "warning" },
  processing: { label: "With Paystack", tone: "brand" },
  awaiting_bank_payment: { label: "To pay from the bank", tone: "warning" },
  needs_attention: { label: "Needs attention", tone: "danger" },
  paid: { label: "Refunded", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export async function fetchOrderRefunds(orderId: string): Promise<OrderRefundSummary> {
  const { data } = await api<{ data: OrderRefundSummary }>(`/admin/orders/${orderId}/refunds`);
  return data;
}

export async function fetchRefunds(status?: RefundStatus): Promise<Refund[]> {
  const { data } = await api<{ data: Refund[] }>(`/admin/refunds${status ? `?status=${status}` : ""}`);
  return data;
}

export async function startRefund(orderId: string, amountKobo: number, reason: string) {
  const { data } = await api<{ data: { id: string; status: RefundStatus } }>(`/admin/orders/${orderId}/refunds`, {
    method: "POST",
    body: JSON.stringify({ amountKobo, reason }),
  });
  return data;
}

export async function approveRefund(refundId: string) {
  await api(`/admin/refunds/${refundId}/approve`, { method: "POST" });
}

export async function cancelRefund(refundId: string) {
  await api(`/admin/refunds/${refundId}/cancel`, { method: "POST" });
}

export async function recordBankRefundPaid(refundId: string, bankReference: string) {
  await api(`/admin/refunds/${refundId}/bank-paid`, {
    method: "POST",
    body: JSON.stringify({ bankReference }),
  });
}
