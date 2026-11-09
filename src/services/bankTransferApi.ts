import { api } from "@/lib/api";

export type BankDetails = { bankName: string; accountName: string; accountNumber: string };

export type BankTransferStatus =
  | "awaiting_receipt"
  | "submitted"
  | "awaiting_second_approval"
  | "approved"
  | "rejected"
  | "expired";

export type CustomerBankTransfer = {
  orderNumber: string;
  amountKobo: number;
  status: BankTransferStatus;
  payBy: string | null;
  bank: BankDetails | null;
  rejectionReason: string | null;
  receipts: { id: string; uploadedAt: string }[];
  canUpload: boolean;
  maxReceipts: number;
};

export async function fetchCustomerBankTransfer(orderId: string): Promise<CustomerBankTransfer> {
  const { data } = await api<{ data: CustomerBankTransfer }>(`/account/orders/${orderId}/bank-transfer`);
  return data;
}

export async function uploadTransferReceipt(orderId: string, file: File, note?: string) {
  const body = new FormData();
  body.append("receipt", file);
  if (note?.trim()) body.append("note", note.trim());
  const { data } = await api<{ data: { receipts: { id: string; uploadedAt: string }[] } }>(
    `/account/orders/${orderId}/bank-transfer/receipts`,
    { method: "POST", body },
  );
  return data.receipts;
}

/** A 5-minute link to one of the customer's own receipts. */
export async function customerReceiptLink(orderId: string, receiptId: string): Promise<string> {
  const { data } = await api<{ data: { url: string } }>(
    `/account/orders/${orderId}/bank-transfer/receipts/${receiptId}`,
  );
  return data.url;
}

export type StaffBankTransferRow = {
  id: string;
  orderId: string;
  orderNumber: string;
  amountKobo: number;
  status: BankTransferStatus;
  submittedAt: string | null;
  createdAt: string;
  payBy: string | null;
  customerName: string;
  customerEmail: string;
  receiptCount: number;
  firstApprovedByName: string | null;
};

export type StaffBankTransfer = {
  id: string;
  orderId: string;
  orderNumber: string;
  amountKobo: number;
  status: BankTransferStatus;
  submittedAt: string | null;
  customerNote: string | null;
  customerName: string;
  customerEmail: string;
  firstApprovedByName: string | null;
  firstApprovedAt: string | null;
  firstApprovedById: string | null;
  rejectionReason: string | null;
  needsTwoApprovals: boolean;
  receipts: { id: string; uploadedAt: string }[];
};

export async function fetchBankTransfers(status?: BankTransferStatus): Promise<StaffBankTransferRow[]> {
  const { data } = await api<{ data: StaffBankTransferRow[] }>(
    `/admin/payments/bank-transfers${status ? `?status=${status}` : ""}`,
  );
  return data;
}

export async function fetchBankTransfer(id: string): Promise<StaffBankTransfer> {
  const { data } = await api<{ data: StaffBankTransfer }>(`/admin/payments/bank-transfers/${id}`);
  return data;
}

export async function staffReceiptLink(transferId: string, receiptId: string): Promise<string> {
  const { data } = await api<{ data: { url: string } }>(
    `/admin/payments/bank-transfers/${transferId}/receipts/${receiptId}`,
  );
  return data.url;
}

export async function approveBankTransfer(id: string, bankReference: string) {
  const { data } = await api<{ data: { result: "approved" | "awaiting_second_approval" } }>(
    `/admin/payments/bank-transfers/${id}/approve`,
    { method: "POST", body: JSON.stringify({ bankReference }) },
  );
  return data.result;
}

export async function rejectBankTransfer(id: string, reason: string) {
  await api(`/admin/payments/bank-transfers/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}
