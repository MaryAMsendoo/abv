"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataTable, TableRowLink } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { TrendChart } from "@/components/admin/ui/TrendChart";
import {
  adminReportDownloadUrl,
  fetchAdminOperationalReport,
  type AdminDateRange,
  type AdminOperationalReport,
} from "@/services/adminInsightsApi";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";

function defaultRange(): AdminDateRange {
  const to = new Date().toISOString().slice(0, 10);
  const from = new Date(Date.parse(`${to}T00:00:00.000Z`) - 29 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return { from, to };
}

function paymentLabel(method: string) {
  if (method === "cash_on_delivery") return "Cash on delivery";
  if (method === "bank_transfer") return "Legacy bank transfer";
  return "Paystack";
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ");
}

export function ReportsPage() {
  const [draftRange, setDraftRange] = useState(defaultRange);
  const [range, setRange] = useState(defaultRange);
  const [report, setReport] = useState<AdminOperationalReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const invalidRange = !draftRange.from || !draftRange.to || draftRange.from > draftRange.to;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchAdminOperationalReport(range)
      .then((result) => {
        if (active) setReport(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "The report could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range, retry]);

  function applyRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!invalidRange) setRange({ ...draftRange });
  }

  const trendPoints = (report?.salesTrend ?? []).map((point) => ({
    weekStart: point.weekStarting,
    label: new Date(`${point.weekStarting}T00:00:00.000Z`).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }),
    orders: point.orders,
    revenue: point.settledKobo / 100,
  }));
  const growthPoints = (report?.customerGrowth ?? []).map((point) => ({
    weekStart: point.weekStarting,
    label: new Date(`${point.weekStarting}T00:00:00.000Z`).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }),
    orders: point.newCustomers,
    revenue: point.newCustomers,
  }));

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store administration"
        title="Reports"
        description="Operational sales, payment, fulfillment, customer, and inventory reports from live records."
        action={
          report && (
            <div className="flex flex-wrap gap-2">
              <a
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-white px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface"
                href={adminReportDownloadUrl(range, "csv")}
              >
                Download CSV
              </a>
              <a
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-white px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface"
                href={adminReportDownloadUrl(range, "pdf")}
              >
                Download PDF
              </a>
            </div>
          )
        }
      />

      <Card>
        <form className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]" onSubmit={applyRange}>
          <Input
            id="report-from"
            label="From"
            max={draftRange.to}
            onChange={(event) => setDraftRange((current) => ({ ...current, from: event.target.value }))}
            required
            type="date"
            value={draftRange.from}
          />
          <Input
            id="report-to"
            label="To"
            min={draftRange.from}
            onChange={(event) => setDraftRange((current) => ({ ...current, to: event.target.value }))}
            required
            type="date"
            value={draftRange.to}
          />
          <Button className="self-end" disabled={invalidRange || loading} type="submit" variant="secondary">
            Apply dates
          </Button>
        </form>
        <p className="mt-3 text-xs leading-5 text-muted">
          Inclusive UTC dates; maximum range is 366 days. Only verified Paystack payments and recorded COD
          collections count as settled sales.
        </p>
        {report && (
          <p className="mt-1 text-xs text-muted">
            Report period: {report.period.from} to {report.period.to}
          </p>
        )}
      </Card>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          <span>{error}</span>
          <Button disabled={loading} onClick={() => setRetry((value) => value + 1)} variant="outline">Retry</Button>
        </div>
      )}
      {loading && !report ? (
        <Card><p aria-live="polite" className="text-sm text-muted">Loading live report…</p></Card>
      ) : report ? (
        <>
          {loading && <p aria-live="polite" className="text-sm text-muted">Refreshing report…</p>}
          <StatGrid>
            <StatCard label="Settled sales" value={formatNaira(report.summary.settledKobo / 100)} hint={`${report.summary.settledOrders} settled orders`} />
            <StatCard label="Orders" value={String(report.summary.totalOrders)} hint={`${report.summary.unitsSold} units in settled orders`} />
            <StatCard label="Average settled order" value={formatNaira(report.summary.averageSettledOrderKobo / 100)} hint="Includes delivery fees." />
            <StatCard label="COD outstanding" value={formatNaira(report.summary.outstandingCodKobo / 100)} hint={`${report.summary.outstandingCodOrders} orders awaiting collection`} />
          </StatGrid>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-foreground">Settled sales trend</h2>
                <Badge tone="neutral">Weekly · UTC</Badge>
              </div>
              <TrendChart
                points={trendPoints}
                summary={`Weekly settled sales for ${report.period.from} to ${report.period.to}.`}
                valueLabel={(value) => `NGN ${Math.round(value / 1000)}k`}
              />
            </Card>
            <Card>
              <h2 className="mb-4 text-lg font-semibold text-foreground">Fulfillment</h2>
              <dl className="grid gap-3 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-muted">Delivered in period</dt><dd className="font-semibold tabular-nums">{report.fulfillment.deliveredOrders}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Currently accepted</dt><dd className="font-semibold tabular-nums">{report.fulfillment.currentlyAccepted}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Currently in transit</dt><dd className="font-semibold tabular-nums">{report.fulfillment.currentlyInTransit}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-muted">Average delivery time</dt><dd className="font-semibold tabular-nums">{report.fulfillment.averageDeliveryHours.toFixed(1)} hours</dd></div>
              </dl>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="grid content-start gap-3">
              <h2 className="text-lg font-semibold text-foreground">Payments by method</h2>
              <DataTable
                caption="Settled and outstanding amounts by payment method"
                columns={[
                  { id: "method", header: "Method", render: (row) => paymentLabel(row.method) },
                  { id: "settled", header: "Settled", cellClass: "tabular-nums", render: (row) => `${row.settledOrders} · ${formatNaira(row.settledKobo / 100)}` },
                  { id: "outstanding", header: "Outstanding", cellClass: "tabular-nums", render: (row) => `${row.outstandingOrders} · ${formatNaira(row.outstandingKobo / 100)}` },
                ]}
                rowKey={(row) => row.method}
                rows={report.payments}
              />
            </section>
            <section className="grid content-start gap-3">
              <h2 className="text-lg font-semibold text-foreground">Orders by status</h2>
              <DataTable
                caption="Orders and settled totals by order status"
                columns={[
                  { id: "status", header: "Status", render: (row) => <span className="capitalize">{statusLabel(row.status)}</span> },
                  { id: "count", header: "Orders", cellClass: "tabular-nums", render: (row) => row.orderCount },
                  { id: "settled", header: "Settled amount", cellClass: "tabular-nums", render: (row) => formatNaira(row.settledKobo / 100) },
                ]}
                rowKey={(row) => row.status}
                rows={report.ordersByStatus}
              />
            </section>
          </div>

          <section className="grid content-start gap-3">
            <h2 className="text-lg font-semibold text-foreground">Sales by category</h2>
            <DataTable
              caption="Product units and line value grouped by category"
              columns={[
                { id: "category", header: "Category", render: (row) => row.name },
                { id: "products", header: "Products sold", cellClass: "tabular-nums", render: (row) => row.productsSold },
                { id: "units", header: "Units", cellClass: "tabular-nums", render: (row) => row.unitsSold },
                { id: "value", header: "Line value", cellClass: "tabular-nums", render: (row) => formatNaira(row.lineValueKobo / 100) },
              ]}
              emptyState={<EmptyState title="No category sales" description="Settled product sales will be grouped here." />}
              rowKey={(row) => row.categoryId}
              rows={report.categories}
            />
          </section>

          <section className="grid content-start gap-3">
            <h2 className="text-lg font-semibold text-foreground">Product sales and stock</h2>
            <DataTable
              caption="Product sales, publication status, and current stock"
              columns={[
                { id: "product", header: "Product", render: (row) => <TableRowLink href={`/admin/products/${row.productId}`}>{row.name}</TableRowLink> },
                { id: "category", header: "Category", render: (row) => row.categoryName },
                { id: "units", header: "Units sold", cellClass: "tabular-nums", render: (row) => row.unitsSold },
                { id: "value", header: "Line value", cellClass: "tabular-nums", render: (row) => formatNaira(row.lineValueKobo / 100) },
                { id: "stock", header: "Available now", cellClass: "tabular-nums", render: (row) => row.availableStock },
                { id: "state", header: "Publication", render: (row) => <span className="capitalize">{row.publicationState}</span> },
              ]}
              emptyState={<EmptyState title="No product sales" description="Product performance will appear after settled orders." />}
              rowKey={(row) => row.productId}
              rows={report.products}
            />
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="grid content-start gap-3">
              <h2 className="text-lg font-semibold text-foreground">Top customers</h2>
              <DataTable
                caption="Customers ranked by settled sales in this period"
                columns={[
                  { id: "customer", header: "Customer", render: (row) => <TableRowLink href={`/admin/customers/${row.customerId}`}>{row.name}</TableRowLink> },
                  { id: "city", header: "City", render: (row) => row.city || "—" },
                  { id: "orders", header: "Orders", cellClass: "tabular-nums", render: (row) => row.orderCount },
                  { id: "settled", header: "Settled", cellClass: "tabular-nums", render: (row) => formatNaira(row.settledKobo / 100) },
                  { id: "last", header: "Last order", render: (row) => row.lastOrderAt ? formatDateTime(row.lastOrderAt) : "—" },
                ]}
                emptyState={<EmptyState title="No customer sales" description="Customers with settled orders will appear here." />}
                rowKey={(row) => row.customerId}
                rows={report.customers}
              />
              <p className="text-xs text-muted">Customer list is capped by the report API.</p>
            </section>
            <section className="grid content-start gap-3">
              <h2 className="text-lg font-semibold text-foreground">Customer growth</h2>
              <TrendChart
                points={growthPoints}
                summary={`Weekly new customer registrations for ${report.period.from} to ${report.period.to}.`}
                valueLabel={(value) => `${Math.round(value)} new`}
              />
            </section>
          </div>

          <section className="grid content-start gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">Low stock</h2>
              <Badge tone="warning">{report.inventory.lowStockVariants} variants</Badge>
            </div>
            <DataTable
              caption="Inventory variants at or below reorder point"
              columns={[
                { id: "product", header: "Product", render: (row) => row.productName },
                { id: "sku", header: "SKU", render: (row) => row.sku },
                { id: "available", header: "Available", cellClass: "tabular-nums", render: (row) => row.available },
                { id: "reorder", header: "Reorder point", cellClass: "tabular-nums", render: (row) => row.reorderPoint },
              ]}
              emptyState={<EmptyState title="No low-stock variants" description="All tracked stock is above reorder point." />}
              rowKey={(row) => row.variantId}
              rows={report.inventory.variants}
            />
            {report.inventory.lowStockVariants > report.inventory.variants.length && (
              <p className="text-xs text-muted">Showing the first {report.inventory.variants.length} low-stock variants.</p>
            )}
          </section>
        </>
      ) : !error ? (
        <EmptyState title="Report unavailable" description="No report data is available right now." />
      ) : null}
    </div>
  );
}
