import { api } from "@/lib/api";

export type FinanceSummary = {
  range: { from: string; to: string };
  receivedKobo: number;
  paystack: { count: number; amountKobo: number; feesKobo: number; paymentsWithoutFee: number };
  bankTransfer: { count: number; amountKobo: number };
  refundedKobo: number;
  refunds: { method: string; count: number; amountKobo: number }[];
  feesLostOnRefundsKobo: number;
  netKobo: number;
  daily: { day: string; receivedKobo: number; refundedKobo: number }[];
  open: {
    refunds: number;
    refundsAmountKobo: number;
    refundsNeedingAttention: number;
    transfersToCheck: number;
    transfersToCheckAmountKobo: number;
  };
};

export type ReconciliationRun = {
  id: string;
  day: string;
  status: "matched" | "differences" | "failed";
  paystackCount: number;
  paystackTotalKobo: number;
  recordedCount: number;
  recordedTotalKobo: number;
  fixedCount: number;
  differences: {
    reference: string;
    problem: "unknown_at_store" | "missing_at_paystack" | "amount_differs";
    paystackAmountKobo?: number;
    recordedAmountKobo?: number;
  }[];
  error: string | null;
  createdAt: string;
};

export async function fetchFinanceSummary(from: string, to: string): Promise<FinanceSummary> {
  const { data } = await api<{ data: FinanceSummary }>(`/admin/finance/summary?from=${from}&to=${to}`);
  return data;
}

export async function fetchReconciliationRuns(): Promise<ReconciliationRun[]> {
  const { data } = await api<{ data: ReconciliationRun[] }>("/admin/finance/reconciliation");
  return data;
}

export async function runReconciliationNow(day: string) {
  const { data } = await api<{ data: { status: string; fixed: number } }>("/admin/finance/reconciliation", {
    method: "POST",
    body: JSON.stringify({ day }),
  });
  return data;
}
