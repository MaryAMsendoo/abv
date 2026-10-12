import type {
  AdminOrderRecord,
  AdminOrderStatus,
  AdminProductRecord,
  AdminStockRecord,
} from "@/data/admin/types";

export type StockLevel = "out" | "low" | "healthy";

export function availableStock(record: AdminStockRecord) {
  return Math.max(record.onHand - record.reserved, 0);
}

export function stockLevel(record: AdminStockRecord): StockLevel {
  const available = availableStock(record);

  if (available <= 0) return "out";
  if (available <= record.reorderPoint) return "low";
  return "healthy";
}

export const ORDER_STATUS_LABEL: Record<AdminOrderStatus, string> = {
  processing: "Processing",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function isRevenueBearing(status: AdminOrderStatus) {
  return status !== "cancelled";
}

export function orderCountByStatus(orders: AdminOrderRecord[]) {
  return orders.reduce<Record<AdminOrderStatus, number>>(
    (counts, order) => {
      counts[order.status] += 1;
      return counts;
    },
    { processing: 0, delivered: 0, cancelled: 0 },
  );
}

export function revenueTotal(orders: AdminOrderRecord[]) {
  return orders
    .filter((order) => isRevenueBearing(order.status))
    .reduce((sum, order) => sum + order.total, 0);
}

export type SalesPoint = {
  weekStart: string;
  label: string;
  orders: number;
  revenue: number;
};

function startOfWeek(value: Date) {
  const date = new Date(value);
  const day = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - day);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

function addDays(value: Date, days: number) {
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

function formatWeekLabel(weekStart: Date) {
  return weekStart.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** Anchored on the newest order so the trend stays meaningful as seeds age. */
export function weeklySalesTrend(
  orders: AdminOrderRecord[],
  weeks = 6,
): SalesPoint[] {
  const dated = orders
    .filter((order) => isRevenueBearing(order.status))
    .map((order) => ({ at: new Date(order.createdAt), order }))
    .sort((a, b) => a.at.getTime() - b.at.getTime());

  const anchor = startOfWeek(dated.length ? dated[dated.length - 1].at : new Date());
  const buckets = new Map<string, SalesPoint>();

  for (let offset = weeks - 1; offset >= 0; offset -= 1) {
    const weekStart = addDays(anchor, -7 * offset);
    buckets.set(weekStart.toISOString(), {
      weekStart: weekStart.toISOString(),
      label: formatWeekLabel(weekStart),
      orders: 0,
      revenue: 0,
    });
  }

  for (const entry of dated) {
    const weekStart = startOfWeek(entry.at).toISOString();
    const bucket = buckets.get(weekStart);

    if (!bucket) continue;
    bucket.orders += 1;
    bucket.revenue += entry.order.total;
  }

  return [...buckets.values()];
}

export type BestSellerRow = {
  productId: string;
  name: string;
  image: string;
  units: number;
  revenue: number;
};

export function bestSellers(
  orders: AdminOrderRecord[],
  products: AdminProductRecord[],
  limit = 5,
): BestSellerRow[] {
  const rows = new Map<string, BestSellerRow>();

  for (const order of orders) {
    if (!isRevenueBearing(order.status)) continue;

    for (const line of order.lines) {
      const row =
        rows.get(line.productId) ??
        {
          productId: line.productId,
          name: line.name,
          image: line.image,
          units: 0,
          revenue: 0,
        };

      row.units += line.quantity;
      row.revenue += line.unitPrice * line.quantity;
      rows.set(line.productId, row);
    }
  }

  return [...rows.values()]
    .filter((row) => products.some((product) => product.id === row.productId))
    .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
    .slice(0, limit);
}

export type CustomerSummary = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  joinedAt: string;
  orders: AdminOrderRecord[];
  orderCount: number;
  totalValue: number;
  lastOrderAt?: string;
};

export function summariseCustomers(
  customers: { id: string; name: string; email: string; phone: string; city: string; joinedAt: string }[],
  orders: AdminOrderRecord[],
): CustomerSummary[] {
  return customers.map((customer) => {
    const theirs = orders.filter((order) => order.customerId === customer.id);

    return {
      ...customer,
      orders: theirs,
      orderCount: theirs.length,
      totalValue: theirs
        .filter((order) => isRevenueBearing(order.status))
        .reduce((sum, order) => sum + order.total, 0),
      lastOrderAt: theirs[0]?.createdAt,
    };
  });
}

export function recentOrders(orders: AdminOrderRecord[], limit = 6) {
  return [...orders]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}
