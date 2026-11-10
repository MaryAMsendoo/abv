import { api } from "@/lib/api";

export type AdminDateRange = { from: string; to: string };

export type AdminDashboardSummary = {
  period: AdminDateRange;
  orderCounts: {
    total: number;
    byStatus: Record<
      "pending" | "accepted" | "rejected" | "cancelled" | "on_transit" | "delivered",
      number
    >;
  };
  payments: {
    paystack: { settledOrders: number; settledKobo: number };
    /** Approved bank transfers (older API versions may not send it). */
    bankTransfer?: { settledOrders: number; settledKobo: number };
    cashOnDelivery: {
      collectedOrders: number;
      collectedKobo: number;
      outstandingOrders: number;
      outstandingKobo: number;
    };
    legacyUnsettledKobo: number;
  };
  trend: Array<{ date: string; orders: number; settledKobo: number }>;
  bestSellers: Array<{
    productId: string;
    name: string;
    imageUrl: string | null;
    unitsSold: number;
    settledKobo: number;
  }>;
  lowStock: {
    totalVariants: number;
    variants: Array<{
      variantId: string;
      productName: string;
      sku: string;
      onHand: number;
      reserved: number;
      available: number;
      reorderPoint: number;
    }>;
  };
  products: { total: number; published: number; draft: number; archived: number };
  customers: { total: number; joinedInPeriod: number };
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    status: "pending" | "accepted" | "rejected" | "cancelled" | "on_transit" | "delivered";
    paymentMethod: string;
    paymentStatus: string;
    totalKobo: number;
    createdAt: string;
  }>;
};

export type AdminOperationalReport = {
  period: AdminDateRange;
  summary: {
    totalOrders: number;
    settledOrders: number;
    settledKobo: number;
    averageSettledOrderKobo: number;
    unitsSold: number;
    lineValueKobo: number;
    deliveryFeesKobo: number;
    outstandingCodOrders: number;
    outstandingCodKobo: number;
  };
  payments: Array<{
    method: "paystack" | "cash_on_delivery" | "bank_transfer";
    settledOrders: number;
    settledKobo: number;
    outstandingOrders: number;
    outstandingKobo: number;
  }>;
  ordersByStatus: Array<{
    status: "pending" | "accepted" | "rejected" | "cancelled" | "on_transit" | "delivered";
    orderCount: number;
    settledOrders: number;
    settledKobo: number;
  }>;
  salesTrend: Array<{ weekStarting: string; orders: number; settledKobo: number }>;
  fulfillment: {
    deliveredOrders: number;
    currentlyAccepted: number;
    currentlyInTransit: number;
    averageDeliveryHours: number;
  };
  categories: Array<{
    categoryId: string;
    name: string;
    productsSold: number;
    lines: number;
    unitsSold: number;
    lineValueKobo: number;
  }>;
  products: Array<{
    productId: string;
    name: string;
    categoryName: string;
    publicationState: "draft" | "published" | "archived";
    unitsSold: number;
    lineValueKobo: number;
    availableStock: number;
  }>;
  customers: Array<{
    customerId: string;
    name: string;
    city: string;
    orderCount: number;
    settledKobo: number;
    lastOrderAt: string | null;
  }>;
  customerGrowth: Array<{ weekStarting: string; newCustomers: number }>;
  inventory: {
    lowStockVariants: number;
    variants: Array<{
      variantId: string;
      productName: string;
      sku: string;
      available: number;
      reorderPoint: number;
    }>;
  };
};

function dateQuery(range: AdminDateRange): string {
  return new URLSearchParams({ from: range.from, to: range.to }).toString();
}

export async function fetchAdminDashboardSummary(
  range: AdminDateRange,
): Promise<AdminDashboardSummary> {
  const { data } = await api<{ data: AdminDashboardSummary }>(
    `/admin/dashboard/summary?${dateQuery(range)}`,
  );
  return data;
}

export async function fetchAdminOperationalReport(
  range: AdminDateRange,
): Promise<AdminOperationalReport> {
  const { data } = await api<{ data: AdminOperationalReport }>(
    `/admin/reports?${dateQuery(range)}`,
  );
  return data;
}

export function adminReportDownloadUrl(
  range: AdminDateRange,
  format: "csv" | "pdf",
): string {
  const params = new URLSearchParams({ ...range, format });
  return `/api/v1/admin/reports?${params.toString()}`;
}
