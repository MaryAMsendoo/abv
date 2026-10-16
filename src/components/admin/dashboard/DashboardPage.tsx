"use client";

import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { DataTable } from "@/components/admin/ui/DataTable";
import { OrderStatusBadge, StockLevelBadge } from "@/components/admin/ui/StatusBadges";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { TrendChart } from "@/components/admin/ui/TrendChart";
import { useAdminState } from "@/context/AdminState";
import { formatDateTime } from "@/data/admin/format";
import {
  availableStock,
  bestSellers,
  orderCountByStatus,
  recentOrders,
  revenueTotal,
  stockLevel,
  weeklySalesTrend,
} from "@/data/admin/selectors";
import { formatNaira } from "@/lib/currency";

export function DashboardPage() {
  const { orders, products, stock, customers } = useAdminState();

  const trend = weeklySalesTrend(orders);
  const statusCounts = orderCountByStatus(orders);
  const published = products.filter((product) => product.publishState === "published");
  const lowStock = stock.filter((record) => stockLevel(record) !== "healthy");
  const leaders = bestSellers(orders, products);
  const latest = recentOrders(orders, 6);
  const trendTotal = trend.reduce((sum, point) => sum + point.revenue, 0);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store administration"
        title="Dashboard"
        description="A summary of the same local records the management pages work with."
        action={
          <ButtonLink href="/admin/orders" variant="outline">
            Review orders
          </ButtonLink>
        }
      />

      <DataNotice>
        Every figure below is prototype management data, not production sales. Nothing is
        charged, shipped, or written to a store backend.
      </DataNotice>

      <StatGrid>
        <StatCard
          label="Recorded value"
          value={formatNaira(revenueTotal(orders))}
          hint="Order totals excluding cancelled records."
        />
        <StatCard
          label="Orders"
          value={String(orders.length)}
          hint={`${statusCounts.processing} still processing, ${statusCounts.delivered} delivered, ${statusCounts.cancelled} cancelled.`}
        />
        <StatCard
          label="Customers"
          value={String(customers.length)}
          hint="Sample directory entries only. No real accounts exist."
        />
        <StatCard
          label="Products"
          value={String(products.length)}
          hint={`${published.length} published, ${products.length - published.length} not on the storefront.`}
        />
      </StatGrid>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-foreground">Value by week</h2>
            <p className="text-sm text-muted">{formatNaira(trendTotal)} over six weeks</p>
          </div>
          <TrendChart
            points={trend}
            summary={`Recorded order value for the six weeks up to the newest order, peaking at ${formatNaira(Math.max(...trend.map((point) => point.revenue), 0))}.`}
            valueLabel={(value) => `NGN ${Math.round(value / 1000)}k`}
          />
        </Card>

        <Card>
          <h2 className="mb-5 text-lg font-semibold text-foreground">Order states</h2>
          <ul className="grid gap-3">
            {(["processing", "delivered", "cancelled"] as const).map((status) => (
              <li
                className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface-subtle px-4 py-3"
                key={status}
              >
                <OrderStatusBadge status={status} />
                <span className="text-sm font-semibold text-foreground tabular-nums">
                  {statusCounts[status]}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-5 text-muted">
            Transitions follow the storefront rules: a processing order can become delivered or
            cancelled, and a finalised order cannot change again.
          </p>
        </Card>
      </div>

      <section className="grid gap-6 xl:grid-cols-2">
        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-foreground">Recent orders</h2>
            <Badge tone="neutral">Newest first</Badge>
          </div>
          <DataTable
            caption="Most recent orders held in local management records"
            columns={[
              {
                id: "order",
                header: "Order",
                render: (order) => (
                  <a
                    className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                    href={`/admin/orders/${order.id}`}
                  >
                    {order.orderNumber}
                  </a>
                ),
              },
              {
                id: "customer",
                header: "Customer",
                render: (order) => order.customerName,
              },
              {
                id: "placed",
                header: "Placed at",
                render: (order) => (
                  <span className="text-muted">{formatDateTime(order.createdAt)}</span>
                ),
              },
              {
                id: "status",
                header: "Status",
                render: (order) => <OrderStatusBadge status={order.status} />,
              },
              {
                id: "total",
                header: "Order value",
                cellClass: "text-right font-semibold tabular-nums",
                render: (order) => formatNaira(order.total),
              },
            ]}
            emptyState={
              <EmptyState
                title="No orders recorded"
                description="Order records appear here as soon as any are added to the local dataset."
              />
            }
            rowKey={(order) => order.id}
            rows={latest}
          />
        </div>

        <Card>
          <h2 className="mb-5 text-lg font-semibold text-foreground">Best sellers</h2>
          {leaders.length === 0 ? (
            <EmptyState
              title="Nothing sold yet"
              description="Best sellers are ranked from the order lines held in the local records."
            />
          ) : (
            <ol className="grid gap-4">
              {leaders.map((row, index) => (
                <li className="flex items-center gap-4" key={row.productId}>
                  <span className="w-4 text-sm font-semibold text-muted tabular-nums">
                    {index + 1}
                  </span>
                  <img
                    alt=""
                    className="size-12 shrink-0 rounded-md border border-border bg-surface object-contain"
                    src={row.image}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{row.name}</p>
                    <p className="text-xs text-muted">{row.units} units recorded</p>
                  </div>
                  <p className="text-sm font-semibold tabular-nums text-foreground">
                    {formatNaira(row.revenue)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">Stock needing attention</h2>
          <ButtonLink href="/admin/inventory" variant="outline">
            Open inventory
          </ButtonLink>
        </div>
        <DataTable
          caption="Products at or below their reorder point"
          columns={[
            {
              id: "product",
              header: "Product",
              render: (record) => {
                const product = products.find((entry) => entry.id === record.productId);

                return (
                  <a
                    className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                    href={`/admin/products/${record.productId}`}
                  >
                    {product?.name ?? record.productId}
                  </a>
                );
              },
            },
            {
              id: "sku",
              header: "SKU",
              render: (record) => <span className="text-muted">{record.sku}</span>,
            },
            {
              id: "available",
              header: "Available",
              cellClass: "tabular-nums",
              render: (record) => availableStock(record),
            },
            {
              id: "reorder",
              header: "Reorder point",
              cellClass: "tabular-nums",
              render: (record) => record.reorderPoint,
            },
            {
              id: "level",
              header: "Stock level",
              render: (record) => <StockLevelBadge level={stockLevel(record)} />,
            },
          ]}
          emptyState={
            <EmptyState
              title="All stock is healthy"
              description="No product sits at or below its reorder point in the local records."
            />
          }
          rowKey={(record) => record.productId}
          rows={lowStock}
        />
      </section>
    </div>
  );
}
