// salesReportsApi.ts — sales records and category reports (stage 3).
// Amounts are kobo. `costs` blocks are null unless the account has
// costs.view (Super Admin).
import { api } from "@/lib/api";

export type Channel = "all" | "online" | "in_store";
export type DayRange = { from: string; to: string };

export type SaleRecord = {
  orderId: string;
  orderNumber: string;
  channel: "online" | "in_store";
  paymentMethod: "paystack" | "bank_transfer" | "cash_on_delivery" | "in_store";
  paymentStatus: string;
  soldAt: string;
  customerName: string;
  servedBy: string | null;
  items: string;
  units: number;
  totalKobo: number;
  discountKobo: number;
  discountReason: string | null;
  payments: Array<{ method: "cash" | "pos"; amountKobo: number; terminal: string | null; reference: string | null }>;
  flagged: boolean;
};

export type SalesRecords = {
  summary: { sales: number; totalKobo: number; inStoreSales: number; inStoreKobo: number; discountKobo: number; flagged: number };
  data: SaleRecord[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
};

export type CategoryFigures = {
  salesKobo: number;
  units: number;
  previousSalesKobo: number;
  onlineKobo: number;
  inStoreKobo: number;
  costs: null | { salesWithCostKobo: number; costKobo: number; profitKobo: number; unitsWithoutCost: number };
};

export type CategoryOverview = {
  range: DayRange;
  previous: DayRange;
  channel: Channel;
  categories: Array<CategoryFigures & { categoryId: string; name: string; slug: string }>;
};

export type CategoryDetail = {
  category: { id: string; name: string; slug: string };
  range: DayRange;
  previous: DayRange;
  channel: Channel;
  figures: CategoryFigures;
  weekly: Array<{ weekStart: string; onlineKobo: number; inStoreKobo: number; units: number }>;
  topItems: Array<{
    variantId: string;
    productId: string;
    productName: string;
    options: string;
    sku: string;
    units: number;
    salesKobo: number;
    costs: null | { salesWithCostKobo: number; costKobo: number };
  }>;
  slowMovers: Array<{
    variantId: string;
    productId: string;
    productName: string;
    options: string;
    sku: string;
    available: number;
    lastSoldAt: string | null;
    unitCostKobo: number | null;
  }>;
  stock: { units: number; valueAtCostKobo: number | null; unitsWithoutCost: number | null };
};

export async function fetchSalesRecords(input: DayRange & {
  channel: Channel;
  method: string;
  terminalId?: string;
  search: string;
  page: number;
  limit: number;
}): Promise<SalesRecords> {
  const query = new URLSearchParams({
    from: input.from,
    to: input.to,
    channel: input.channel,
    method: input.method,
    search: input.search,
    page: String(input.page),
    limit: String(input.limit),
  });
  if (input.terminalId) query.set("terminalId", input.terminalId);
  return api<SalesRecords>(`/admin/sales?${query}`);
}

export async function fetchCategoryOverview(range: DayRange, channel: Channel): Promise<CategoryOverview> {
  const query = new URLSearchParams({ from: range.from, to: range.to, channel });
  return (await api<{ data: CategoryOverview }>(`/admin/reports/categories?${query}`)).data;
}

export async function fetchCategoryDetail(categoryId: string, range: DayRange, channel: Channel): Promise<CategoryDetail> {
  const query = new URLSearchParams({ from: range.from, to: range.to, channel });
  return (await api<{ data: CategoryDetail }>(`/admin/reports/categories/${encodeURIComponent(categoryId)}?${query}`)).data;
}
