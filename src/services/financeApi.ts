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
  /** Money taken at the shop (cash and each POS terminal). */
  inStore: {
    cash: { count: number; amountKobo: number };
    terminals: { terminalId: string; name: string; location: string; count: number; amountKobo: number }[];
    amountKobo: number;
    tills: { closed: number; stillOpen: number; unbalanced: number; cashDifferenceKobo: number; posDifferenceKobo: number };
    /** In-store sales per Lagos day (YYYY-MM-DD → kobo); days without sales are left out. */
    daily: Record<string, number>;
  };
  /** Super Admin only (costs.view); null for everyone else. */
  profit: null | {
    channel: "online" | "in_store";
    salesKobo: number;
    salesWithCostKobo: number;
    costKobo: number;
    /** Discounts on items with a cost price (each order's shared by value). */
    discountKobo: number;
    /** Paystack fees on items with a cost price. */
    feesKobo: number;
    unitsWithoutCost: number;
  }[];
  /** Super Admin only (costs.view + expenses.manage): one row per day of the range. */
  profitDaily: ProfitDay[] | null;
  open: {
    refunds: number;
    refundsAmountKobo: number;
    refundsNeedingAttention: number;
    transfersToCheck: number;
    transfersToCheckAmountKobo: number;
  };
};

type ChannelFigures = { salesKobo: number; salesWithCostKobo: number; costKobo: number; discountKobo: number; unitsWithoutCost: number };
export type ProfitDay = { day: string; online: ChannelFigures; inStore: ChannelFigures; paystackFeesKobo: number; expensesKobo: number };

/**
 * A day's figures for one channel (the same sums as the backend's
 * profitFigures). Paystack fees count only online; expenses are the whole
 * shop's, so they (and net profit) count only for "all".
 */
export function profitFigures(day: ProfitDay, channel: "all" | "online" | "in_store") {
  const parts = [channel !== "in_store" ? day.online : null, channel !== "online" ? day.inStore : null].filter(
    (part): part is ChannelFigures => part !== null,
  );
  const sum = (key: keyof ChannelFigures) => parts.reduce((total, part) => total + part[key], 0);
  const salesWithCostKobo = sum("salesWithCostKobo");
  const costKobo = sum("costKobo");
  const discountKobo = sum("discountKobo");
  const feesKobo = channel !== "in_store" ? day.paystackFeesKobo : 0;
  const grossProfitKobo = salesWithCostKobo - costKobo - discountKobo - feesKobo;
  const expensesKobo = channel === "all" ? day.expensesKobo : 0;
  return {
    day: day.day,
    salesKobo: sum("salesKobo"),
    costKobo,
    discountKobo,
    feesKobo,
    grossProfitKobo,
    expensesKobo,
    netProfitKobo: grossProfitKobo - expensesKobo,
    unitsWithoutCost: sum("unitsWithoutCost"),
  };
}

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

// Expenses (Super Admin only: expenses.manage)

export const EXPENSE_CATEGORIES = [
  { value: "rent", label: "Rent" },
  { value: "salaries", label: "Salaries and wages" },
  { value: "transport", label: "Transport and delivery" },
  { value: "power", label: "Electricity and fuel" },
  { value: "supplies", label: "Packaging and supplies" },
  { value: "marketing", label: "Marketing and ads" },
  { value: "repairs", label: "Repairs" },
  { value: "other", label: "Other" },
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]["value"];
export const expenseCategoryLabel = (category: ExpenseCategory) =>
  EXPENSE_CATEGORIES.find((entry) => entry.value === category)?.label ?? category;

export type Expense = {
  id: string;
  spentOn: string;
  amountKobo: number;
  category: ExpenseCategory;
  description: string;
  recordedBy: string;
  createdAt: string;
};
export type ExpenseList = {
  expenses: Expense[];
  byCategory: { category: ExpenseCategory; count: number; amountKobo: number }[];
  totalKobo: number;
};

export async function fetchExpenses(from: string, to: string): Promise<ExpenseList> {
  const { data } = await api<{ data: ExpenseList }>(`/admin/expenses?from=${from}&to=${to}`);
  return data;
}

export async function recordExpense(input: { spentOn: string; amountKobo: number; category: ExpenseCategory; description: string }) {
  const { data } = await api<{ data: { id: string } }>("/admin/expenses", { method: "POST", body: JSON.stringify(input) });
  return data;
}

/** Needs the transaction PIN (wrap in useStepUp). */
export async function removeExpense(id: string) {
  await api(`/admin/expenses/${encodeURIComponent(id)}`, { method: "DELETE" });
}
