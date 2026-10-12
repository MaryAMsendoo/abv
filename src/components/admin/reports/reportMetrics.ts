import {
  ORDER_STATUS_LABEL,
  bestSellers,
  isRevenueBearing,
  orderCountByStatus,
  revenueTotal,
  summariseCustomers,
  weeklySalesTrend,
} from "@/data/admin/selectors";
import type { SalesPoint } from "@/data/admin/selectors";
import type {
  AdminCategoryRecord,
  AdminCustomerRecord,
  AdminOrderRecord,
  AdminOrderStatus,
  AdminProductRecord,
} from "@/data/admin/types";

export const REPORT_WINDOWS = [4, 6, 8];

export type ReportScope = {
  weeks: number;
  from: string;
  points: SalesPoint[];
  orders: AdminOrderRecord[];
  counted: AdminOrderRecord[];
};

export function buildReportScope(
  orders: AdminOrderRecord[],
  weeks: number,
): ReportScope {
  const points = weeklySalesTrend(orders, weeks);
  const from = points[0]?.weekStart ?? "";
  const fromTime = from ? new Date(from).getTime() : 0;

  const scoped = from
    ? orders.filter((order) => new Date(order.createdAt).getTime() >= fromTime)
    : [...orders];

  return {
    weeks,
    from,
    points,
    orders: scoped,
    counted: scoped.filter((order) => isRevenueBearing(order.status)),
  };
}

export type ReportSummary = {
  recordedValue: number;
  lineValue: number;
  deliveryValue: number;
  units: number;
  averageOrderValue: number;
  itemsPerOrder: number;
};

export function summariseReportScope(counted: AdminOrderRecord[]): ReportSummary {
  const lineValue = counted.reduce(
    (sum, order) => sum + order.subtotal,
    0,
  );
  const deliveryValue = counted.reduce(
    (sum, order) => sum + order.deliveryFee,
    0,
  );
  const units = counted.reduce(
    (sum, order) => sum + order.lines.reduce((lines, line) => lines + line.quantity, 0),
    0,
  );
  const recordedValue = revenueTotal(counted);
  const orderCount = counted.length;

  return {
    recordedValue,
    lineValue,
    deliveryValue,
    units,
    averageOrderValue: orderCount ? recordedValue / orderCount : 0,
    itemsPerOrder: orderCount ? units / orderCount : 0,
  };
}

export type CategoryReportRow = {
  categoryId: string;
  name: string;
  productsSold: number;
  lines: number;
  units: number;
  value: number;
  share: number;
};

export function categoryBreakdown(
  counted: AdminOrderRecord[],
  products: AdminProductRecord[],
  categories: AdminCategoryRecord[],
): CategoryReportRow[] {
  const bucket = new Map<
    string,
    { units: number; value: number; lines: number; productIds: Set<string> }
  >();

  for (const category of categories) {
    bucket.set(category.id, { units: 0, value: 0, lines: 0, productIds: new Set() });
  }

  for (const order of counted) {
    for (const line of order.lines) {
      const product = products.find((entry) => entry.id === line.productId);

      if (!product) continue;

      const row =
        bucket.get(product.categoryId) ??
        { units: 0, value: 0, lines: 0, productIds: new Set<string>() };

      row.units += line.quantity;
      row.value += line.unitPrice * line.quantity;
      row.lines += 1;
      row.productIds.add(product.id);
      bucket.set(product.categoryId, row);
    }
  }

  const total = [...bucket.values()].reduce((sum, row) => sum + row.value, 0);

  return categories
    .map((category) => {
      const row = bucket.get(category.id);

      return {
        categoryId: category.id,
        name: category.name,
        productsSold: row?.productIds.size ?? 0,
        lines: row?.lines ?? 0,
        units: row?.units ?? 0,
        value: row?.value ?? 0,
        share: total > 0 ? (row?.value ?? 0) / total : 0,
      };
    })
    .sort((a, b) => b.value - a.value || b.units - a.units || a.name.localeCompare(b.name));
}

export type ProductReportRow = {
  productId: string;
  name: string;
  image: string;
  categoryName: string;
  publishState: AdminProductRecord["publishState"];
  units: number;
  value: number;
  share: number;
};

export function productBreakdown(
  counted: AdminOrderRecord[],
  products: AdminProductRecord[],
  categories: AdminCategoryRecord[],
): ProductReportRow[] {
  const sold = bestSellers(counted, products, products.length);
  const total = sold.reduce((sum, row) => sum + row.revenue, 0);
  const categoryName = (categoryId: string) =>
    categories.find((category) => category.id === categoryId)?.name ?? categoryId;

  const soldRows: ProductReportRow[] = sold.map((row) => {
    const product = products.find((entry) => entry.id === row.productId);

    return {
      productId: row.productId,
      name: row.name,
      image: row.image,
      categoryName: categoryName(product?.categoryId ?? ""),
      publishState: product?.publishState ?? "draft",
      units: row.units,
      value: row.revenue,
      share: total > 0 ? row.revenue / total : 0,
    };
  });

  const unsoldRows: ProductReportRow[] = products
    .filter((product) => !sold.some((row) => row.productId === product.id))
    .map((product) => ({
      productId: product.id,
      name: product.name,
      image: product.image,
      categoryName: categoryName(product.categoryId),
      publishState: product.publishState,
      units: 0,
      value: 0,
      share: 0,
    }));

  return [...soldRows, ...unsoldRows].sort(
    (a, b) => b.value - a.value || b.units - a.units || a.name.localeCompare(b.name),
  );
}

export type StatusReportRow = {
  status: AdminOrderStatus;
  label: string;
  count: number;
  value: number;
  share: number;
};

export function statusBreakdown(orders: AdminOrderRecord[]): StatusReportRow[] {
  const counts = orderCountByStatus(orders);
  const total = revenueTotal(orders);

  return (["processing", "delivered", "cancelled"] as const).map((status) => {
    const value = revenueTotal(orders.filter((order) => order.status === status));

    return {
      status,
      label: ORDER_STATUS_LABEL[status],
      count: counts[status],
      value,
      share: total > 0 ? value / total : 0,
    };
  });
}

export type CustomerReportRow = {
  id: string;
  name: string;
  city: string;
  orderCount: number;
  totalValue: number;
  lastOrderAt?: string;
};

export function customerBreakdown(
  customers: AdminCustomerRecord[],
  counted: AdminOrderRecord[],
): CustomerReportRow[] {
  return summariseCustomers(customers, counted)
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      city: entry.city,
      orderCount: entry.orderCount,
      totalValue: entry.totalValue,
      lastOrderAt: entry.lastOrderAt,
    }))
    .sort((a, b) => b.totalValue - a.totalValue || a.name.localeCompare(b.name));
}
