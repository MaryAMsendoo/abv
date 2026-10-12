"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { DataTable } from "@/components/admin/ui/DataTable";
import {
  OrderStatusBadge,
  StockLevelBadge,
} from "@/components/admin/ui/StatusBadges";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { TrendChart } from "@/components/admin/ui/TrendChart";
import { ShareBar } from "@/components/admin/reports/ShareBar";
import {
  REPORT_WINDOWS,
  buildReportScope,
  categoryBreakdown,
  customerBreakdown,
  productBreakdown,
  statusBreakdown,
  summariseReportScope,
} from "@/components/admin/reports/reportMetrics";
import { useAdminState } from "@/context/AdminState";
import { availableStock, stockLevel } from "@/data/admin/selectors";
import { formatDate } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";

export function ReportsPage() {
  const { orders, products, categories, customers, stockFor } = useAdminState();
  const [weeks, setWeeks] = useState(6);

  const scope = useMemo(() => buildReportScope(orders, weeks), [orders, weeks]);
  const summary = summariseReportScope(scope.counted);
  const byCategory = categoryBreakdown(scope.counted, products, categories);
  const byProduct = productBreakdown(scope.counted, products, categories);
  const byStatus = statusBreakdown(scope.orders);
  const byCustomer = customerBreakdown(customers, scope.counted);

  const trendTotal = scope.points.reduce((sum, point) => sum + point.revenue, 0);
  const peakWeek = scope.points.reduce(
    (best, point) => (point.revenue > best.revenue ? point : best),
    scope.points[0] ?? { revenue: 0, orders: 0, label: "", weekStart: "" },
  );
  const firstPoint = scope.points[0];
  const lastPoint = scope.points[scope.points.length - 1];
  const categoryValue = byCategory.reduce((sum, row) => sum + row.value, 0);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store administration"
        title="Reports"
        description="Breakdowns assembled from the same local order, product and category records the management pages edit. Choose a window, then read the tables underneath it."
      />

      <DataNotice>
        These figures are derived from prototype records held in this admin session, not production
        sales. Nothing is queried from a warehouse, and no finished report file is produced.
      </DataNotice>

      <Card>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] lg:items-start">
          <Select
            id="report-window"
            label="Reporting window"
            onChange={(event) => setWeeks(Number(event.target.value))}
            value={weeks}
          >
            {REPORT_WINDOWS.map((option) => (
              <option key={option} value={option}>
                Last {option} weeks
              </option>
            ))}
          </Select>
          <div className="grid gap-2 text-sm leading-6 text-muted">
            <p>
              The window counts back from the week of the newest recorded order, so it always
              contains data.
            </p>
            {firstPoint && lastPoint && (
              <p>
                Weeks starting{" "}
                <span className="font-semibold text-foreground">{firstPoint.label}</span> to{" "}
                <span className="font-semibold text-foreground">{lastPoint.label}</span>.
              </p>
            )}
            <p>
              <span className="font-semibold text-foreground">
                {scope.counted.length} of {orders.length}
              </span>{" "}
              recorded orders fall inside this window and carry value;{" "}
              {scope.orders.length - scope.counted.length} more are inside it but cancelled.
            </p>
          </div>
        </div>
      </Card>

      <StatGrid>
        <StatCard
          label="Recorded value"
          value={formatNaira(summary.recordedValue)}
          hint="Order totals for the window, excluding cancelled orders."
        />
        <StatCard
          label="Average order value"
          value={formatNaira(summary.averageOrderValue)}
          hint={`Recorded value ÷ ${scope.counted.length} non-cancelled orders in the window.`}
        />
        <StatCard
          label="Items per order"
          value={summary.itemsPerOrder.toFixed(2)}
          hint={`${summary.units} units ÷ ${scope.counted.length} non-cancelled orders.`}
        />
        <StatCard
          label="Line value"
          value={formatNaira(summary.lineValue)}
          hint={`Excludes ${formatNaira(summary.deliveryValue)} of delivery fees carried on those orders.`}
        />
      </StatGrid>

      <Card>
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-foreground">Value by week</h2>
          <p className="text-sm text-muted">
            {formatNaira(trendTotal)} over {weeks} weeks
          </p>
        </div>
        <TrendChart
          points={scope.points}
          summary={`Recorded order value for the ${weeks} weeks up to the newest order, peaking at ${formatNaira(peakWeek.revenue)} in the week starting ${peakWeek.label}.`}
          valueLabel={(value) => `NGN ${Math.round(value / 1000)}k`}
        />
        <p className="mt-4 text-xs leading-5 text-muted">
          Weekly buckets use each order&apos;s total, which includes its delivery fee, and skip
          cancelled orders — the same rule the dashboard trend applies.
        </p>
      </Card>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">Value by category</h2>
          <Badge tone="neutral">Order lines grouped by product category</Badge>
        </div>
        <DataTable
          caption="Units and line value grouped by the category of each ordered product"
          columns={[
            {
              id: "category",
              header: "Category",
              render: (row) => (
                <div>
                  <p className="font-semibold text-foreground">{row.name}</p>
                  <p className="text-xs text-muted">/{row.categoryId}</p>
                </div>
              ),
            },
            {
              id: "products",
              header: "Products sold",
              cellClass: "tabular-nums",
              render: (row) => row.productsSold,
            },
            {
              id: "lines",
              header: "Lines",
              cellClass: "tabular-nums",
              render: (row) => row.lines,
            },
            {
              id: "units",
              header: "Units",
              cellClass: "tabular-nums",
              render: (row) => row.units,
            },
            {
              id: "value",
              header: "Line value",
              cellClass: "text-right font-semibold tabular-nums",
              render: (row) => formatNaira(row.value),
            },
            {
              id: "share",
              header: "Share",
              headerClass: "text-right",
              cellClass: "text-right",
              render: (row) => (
                <ShareBar
                  label={`${row.name} holds ${Math.round(row.share * 100)} percent of line value in the window`}
                  share={row.share}
                />
              ),
            },
          ]}
          footer={
            <tr>
              <td className="px-4 py-3 font-semibold text-foreground" colSpan={3}>
                Grouped total
              </td>
              <td className="px-4 py-3 tabular-nums">
                {byCategory.reduce((sum, row) => sum + row.units, 0)}
              </td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                {formatNaira(categoryValue)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">100%</td>
            </tr>
          }
          rowKey={(row) => row.categoryId}
          rows={byCategory}
        />
        <p className="mt-3 text-xs leading-5 text-muted">
          Line value is unit price times quantity on each order line, without the delivery fee.
          Categories with no lines in the window stay listed at zero so the gap is visible.
        </p>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">Units and value by product</h2>
          <Badge tone="neutral">Ranked on line value</Badge>
        </div>
        <DataTable
          caption="Units sold and line value for every product in the local catalogue"
          columns={[
            {
              id: "product",
              header: "Product",
              render: (row) => (
                <div className="flex items-center gap-3">
                  <img
                    alt=""
                    className="size-11 shrink-0 rounded-md border border-border bg-surface object-contain"
                    src={row.image}
                  />
                  <div className="min-w-0">
                    <a
                      className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                      href={`/admin/products/${row.productId}`}
                    >
                      {row.name}
                    </a>
                    <p className="text-xs text-muted">
                      {row.publishState === "published"
                        ? row.categoryName
                        : `${row.categoryName} · ${row.publishState}`}
                    </p>
                  </div>
                </div>
              ),
            },
            {
              id: "units",
              header: "Units",
              cellClass: "tabular-nums",
              render: (row) => row.units,
            },
            {
              id: "value",
              header: "Line value",
              cellClass: "text-right font-semibold tabular-nums",
              render: (row) => formatNaira(row.value),
            },
            {
              id: "share",
              header: "Share",
              headerClass: "text-right",
              cellClass: "text-right",
              render: (row) => (
                <ShareBar
                  label={`${row.name} holds ${Math.round(row.share * 100)} percent of line value in the window`}
                  share={row.share}
                />
              ),
            },
            {
              id: "stock",
              header: "Available now",
              render: (row) => {
                const record = stockFor(row.productId);

                if (!record) {
                  return <span className="text-muted">No stock record</span>;
                }

                return (
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums text-foreground">
                      {availableStock(record)}
                    </span>
                    <StockLevelBadge level={stockLevel(record)} />
                  </div>
                );
              },
            },
          ]}
          emptyState={
            <EmptyState
              title="No products to report on"
              description="Product rows are built from the local catalogue, so this table stays empty until products exist."
            />
          }
          footer={
            <tr>
              <td className="px-4 py-3 font-semibold text-foreground" colSpan={1}>
                Catalogue total
              </td>
              <td className="px-4 py-3 tabular-nums">
                {byProduct.reduce((sum, row) => sum + row.units, 0)}
              </td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                {formatNaira(byProduct.reduce((sum, row) => sum + row.value, 0))}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">100%</td>
              <td className="px-4 py-3 text-muted">Stock is current, not windowed</td>
            </tr>
          }
          rowKey={(row) => row.productId}
          rows={byProduct}
        />
        <p className="mt-3 text-xs leading-5 text-muted">
          The same grouping rule the dashboard best sellers use — only lines on non-cancelled
          orders count — but ranked on value and cut to this window, so a figure here can be lower
          than the all-time dashboard list. Products with no such lines show zero units, including
          drafts that were never published.
        </p>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">Orders and value by status</h2>
          <Badge tone="neutral">All statuses counted</Badge>
        </div>
        <DataTable
          caption="Order counts and recorded value grouped by order status"
          columns={[
            {
              id: "status",
              header: "Status",
              render: (row) => <OrderStatusBadge status={row.status} />,
            },
            {
              id: "count",
              header: "Orders",
              cellClass: "tabular-nums",
              render: (row) => row.count,
            },
            {
              id: "value",
              header: "Recorded value",
              cellClass: "text-right font-semibold tabular-nums",
              render: (row) =>
                row.status === "cancelled" ? (
                  <span className="text-muted">Excluded</span>
                ) : (
                  formatNaira(row.value)
                ),
            },
            {
              id: "share",
              header: "Share of value",
              headerClass: "text-right",
              cellClass: "text-right",
              render: (row) => (
                <ShareBar
                  label={`${row.label} orders hold ${Math.round(row.share * 100)} percent of recorded value in the window`}
                  share={row.share}
                />
              ),
            },
          ]}
          footer={
            <tr>
              <td className="px-4 py-3 font-semibold text-foreground">Window total</td>
              <td className="px-4 py-3 tabular-nums">{scope.orders.length}</td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                {formatNaira(summary.recordedValue)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">100%</td>
            </tr>
          }
          rowKey={(row) => row.status}
          rows={byStatus}
        />
        <p className="mt-3 text-xs leading-5 text-muted">
          Cancelled orders appear in the counts but contribute nothing to value: a status only adds
          to revenue when it is not cancelled, so delivered plus processing equals the recorded
          value shown above. The {scope.orders.length - scope.counted.length} cancelled{" "}
          {scope.orders.length - scope.counted.length === 1 ? "order" : "orders"} in this window are
          still real records — read them on the orders page.
        </p>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">Value by customer record</h2>
          <Badge tone="neutral">Sample directory only</Badge>
        </div>
        <DataTable
          caption="Order counts and recorded value grouped by the customer on each order"
          columns={[
            {
              id: "customer",
              header: "Customer",
              render: (row) => (
                <div>
                  <a
                    className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                    href={`/admin/customers/${row.id}`}
                  >
                    {row.name}
                  </a>
                  <p className="text-xs text-muted">{row.city}</p>
                </div>
              ),
            },
            {
              id: "orders",
              header: "Orders",
              cellClass: "tabular-nums",
              render: (row) => row.orderCount,
            },
            {
              id: "value",
              header: "Recorded value",
              cellClass: "text-right font-semibold tabular-nums",
              render: (row) => formatNaira(row.totalValue),
            },
            {
              id: "latest",
              header: "Latest order",
              render: (row) =>
                row.lastOrderAt ? (
                  <span className="text-muted">{formatDate(row.lastOrderAt)}</span>
                ) : (
                  <span className="text-muted">No order in the window</span>
                ),
            },
          ]}
          emptyState={
            <EmptyState
              title="No customer records"
              description="Customer rows come from the sample directory behind the customers page."
            />
          }
          footer={
            <tr>
              <td className="px-4 py-3 font-semibold text-foreground">
                {byCustomer.length} directory entries
              </td>
              <td className="px-4 py-3 tabular-nums">
                {byCustomer.reduce((sum, row) => sum + row.orderCount, 0)}
              </td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                {formatNaira(byCustomer.reduce((sum, row) => sum + row.totalValue, 0))}
              </td>
              <td className="px-4 py-3 text-muted">Same non-cancelled orders as above</td>
            </tr>
          }
          rowKey={(row) => row.id}
          rows={byCustomer}
        />
        <p className="mt-3 text-xs leading-5 text-muted">
          These are fictional directory entries used for the prototype. Value follows the customer
          field on each order and excludes cancelled orders.
        </p>
      </section>

      <Card>
        <h2 className="text-lg font-semibold text-foreground">How the window figures tie together</h2>
        <ul className="mt-4 grid gap-2 text-sm leading-6 text-muted">
          <li>
            Line value {formatNaira(summary.lineValue)} plus delivery fees{" "}
            {formatNaira(summary.deliveryValue)} equals the recorded value{" "}
            <span className="font-semibold text-foreground">{formatNaira(summary.recordedValue)}</span>.
          </li>
          <li>
            Category line values and product line values both add up to the same{" "}
            {formatNaira(categoryValue)} because they group the identical set of order lines.
          </li>
          <li>
            Customer values add up to the recorded value because they group the same non-cancelled
            orders by the customer field on each order.
          </li>
          <li>
            Average order value is the recorded value ÷ {scope.counted.length}{" "}
            {scope.counted.length === 1 ? "order" : "orders"}, and items per order is{" "}
            {summary.units} units ÷ the same count ={" "}
            <span className="font-semibold text-foreground">
              {summary.itemsPerOrder.toFixed(2)}
            </span>
            .
          </li>
        </ul>
      </Card>
    </div>
  );
}
