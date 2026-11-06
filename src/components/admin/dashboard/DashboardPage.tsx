"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataTable, TableRowLink } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { TrendChart } from "@/components/admin/ui/TrendChart";
import {
  fetchAdminDashboardSummary,
  type AdminDashboardSummary,
  type AdminDateRange,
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

function orderStatusLabel(status: string) {
  return status.replaceAll("_", " ");
}

function orderStatusTone(status: string): "brand" | "success" | "danger" | "neutral" {
  if (status === "delivered") return "success";
  if (status === "cancelled" || status === "rejected") return "danger";
  if (status === "pending" || status === "on_transit") return "brand";
  return "neutral";
}

export function DashboardPage() {
  const [draftRange, setDraftRange] = useState(defaultRange);
  const [range, setRange] = useState(defaultRange);
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const invalidRange = !draftRange.from || !draftRange.to || draftRange.from > draftRange.to;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchAdminDashboardSummary(range)
      .then((result) => {
        if (active) setSummary(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "The dashboard could not be loaded.");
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

  const points = (summary?.trend ?? []).map((point) => ({
    weekStart: point.date,
    label: new Date(`${point.date}T00:00:00.000Z`).toLocaleDateString("en-NG", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }),
    orders: point.orders,
    revenue: point.settledKobo / 100,
  }));
  const settledKobo =
    (summary?.payments.paystack.settledKobo ?? 0) +
    (summary?.payments.cashOnDelivery.collectedKobo ?? 0);

  return (
    <div className="mx-auto grid min-w-0 w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store administration"
        title="Dashboard"
        description="Live order, payment, stock, product, and customer summaries from the store."
        action={<ButtonLink href="/admin/orders" variant="outline">Review orders</ButtonLink>}
      />

      <Card>
        <form
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
          onSubmit={applyRange}
        >
          <Input
            id="dashboard-from"
            label="From"
            max={draftRange.to}
            onChange={(event) => setDraftRange((current) => ({ ...current, from: event.target.value }))}
            required
            type="date"
            value={draftRange.from}
          />
          <Input
            id="dashboard-to"
            label="To"
            min={draftRange.from}
            onChange={(event) => setDraftRange((current) => ({ ...current, to: event.target.value }))}
            required
            type="date"
            value={draftRange.to}
          />
          <Button
            className="w-full self-end xl:w-auto"
            disabled={invalidRange || loading}
            type="submit"
            variant="secondary"
          >
            Apply dates
          </Button>
        </form>
        <p className="mt-3 text-xs leading-5 text-muted">
          Order and settled-payment figures use this inclusive UTC date range. Only verified Paystack payments
          and recorded COD collections count as settled revenue.
        </p>
      </Card>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          <span>{error}</span>
          <Button disabled={loading} onClick={() => setRetry((value) => value + 1)} variant="outline">Retry</Button>
        </div>
      )}

      {loading && !summary ? (
        <Card><p aria-live="polite" className="text-sm text-muted">Loading live dashboard…</p></Card>
      ) : summary ? (
        <>
          {loading && <p aria-live="polite" className="text-sm text-muted">Refreshing dashboard…</p>}
          <StatGrid>
            <StatCard
              label="Settled revenue"
              value={formatNaira(settledKobo / 100)}
              hint={`${summary.payments.paystack.settledOrders + summary.payments.cashOnDelivery.collectedOrders} settled orders`}
            />
            <StatCard
              label="Orders"
              value={String(summary.orderCounts.total)}
              hint={`${summary.orderCounts.byStatus.pending} pending, ${summary.orderCounts.byStatus.on_transit} in transit`}
            />
            <StatCard
              label="Customers"
              value={String(summary.customers.total)}
              hint={`${summary.customers.joinedInPeriod} joined in this period`}
            />
            <StatCard
              label="Products"
              value={String(summary.products.total)}
              hint={`${summary.products.published} published · ${summary.products.draft} drafts`}
            />
          </StatGrid>

          <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card className="min-w-0">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-foreground">Settled sales by day</h2>
                <p className="text-sm text-muted">{formatNaira(settledKobo / 100)} for selected dates</p>
              </div>
              <TrendChart
                points={points}
                summary={`Daily settled sales from ${summary.period.from} to ${summary.period.to}.`}
                valueLabel={(value) => `NGN ${Math.round(value / 1000)}k`}
              />
            </Card>
            <Card className="min-w-0">
              <h2 className="mb-5 text-lg font-semibold text-foreground">Payments</h2>
              <dl className="grid gap-4 text-sm">
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 sm:flex-nowrap">
                  <dt className="text-muted">Paystack settled</dt>
                  <dd className="break-all text-right font-semibold tabular-nums">{formatNaira(summary.payments.paystack.settledKobo / 100)}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 sm:flex-nowrap">
                  <dt className="text-muted">COD collected</dt>
                  <dd className="break-all text-right font-semibold tabular-nums">{formatNaira(summary.payments.cashOnDelivery.collectedKobo / 100)}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 sm:flex-nowrap">
                  <dt className="text-muted">COD outstanding</dt>
                  <dd className="break-all text-right font-semibold tabular-nums">{formatNaira(summary.payments.cashOnDelivery.outstandingKobo / 100)}</dd>
                </div>
              </dl>
              <ButtonLink className="mt-5" href="/admin/payments" variant="outline">View payments</ButtonLink>
            </Card>
          </div>

          <div className="grid min-w-0 gap-6 xl:grid-cols-2">
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground">Recent orders</h2>
                <ButtonLink href="/admin/orders" variant="outline">All orders</ButtonLink>
              </div>
              <DataTable
                caption="Recent live orders"
                columns={[
                  { id: "number", header: "Order", render: (row) => <TableRowLink href={`/admin/orders/${row.id}`}>{row.orderNumber}</TableRowLink> },
                  { id: "customer", header: "Customer", render: (row) => row.customerName },
                  { id: "status", header: "Status", render: (row) => <Badge tone={orderStatusTone(row.status)}>{orderStatusLabel(row.status)}</Badge> },
                  { id: "total", header: "Total", cellClass: "text-right font-semibold tabular-nums", render: (row) => formatNaira(row.totalKobo / 100) },
                ]}
                emptyState={<EmptyState title="No orders in this period" description="New orders will appear here when customers check out." />}
                rowKey={(row) => row.id}
                rows={summary.recentOrders}
              />
            </section>
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground">Stock needing attention</h2>
                <ButtonLink href="/admin/inventory" variant="outline">Open inventory</ButtonLink>
              </div>
              <DataTable
                caption="Live variants at or below their reorder point"
                columns={[
                  { id: "product", header: "Product", render: (row) => row.productName },
                  { id: "sku", header: "SKU", render: (row) => <span className="text-muted">{row.sku}</span> },
                  { id: "available", header: "Available", cellClass: "tabular-nums", render: (row) => row.available },
                  { id: "reorder", header: "Reorder point", cellClass: "tabular-nums", render: (row) => row.reorderPoint },
                ]}
                emptyState={<EmptyState title="No low-stock variants" description="All tracked variants are above their reorder points." />}
                rowKey={(row) => row.variantId}
                rows={summary.lowStock.variants}
              />
              {summary.lowStock.totalVariants > summary.lowStock.variants.length && (
                <p className="mt-2 text-xs text-muted">
                  Showing {summary.lowStock.variants.length} of {summary.lowStock.totalVariants} low-stock variants.
                </p>
              )}
            </section>
          </div>

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">Best sellers</h2>
              <Badge tone="neutral">Settled orders only</Badge>
            </div>
            {summary.bestSellers.length === 0 ? (
              <EmptyState title="No settled sales yet" description="Products will rank here once payments are settled." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                {summary.bestSellers.map((product, index) => (
                  <Card className="grid gap-3" key={product.productId}>
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted">#{index + 1}</span>
                    {product.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img alt="" className="h-28 w-full rounded-md border border-border object-contain" src={product.imageUrl} />
                    ) : (
                      <div aria-hidden className="h-28 rounded-md border border-border bg-surface-subtle" />
                    )}
                    <div>
                      <p className="font-semibold text-foreground">{product.name}</p>
                      <p className="text-xs text-muted">{product.unitsSold} units · {formatNaira(product.settledKobo / 100)}</p>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      ) : !error ? (
        <EmptyState title="Dashboard unavailable" description="No dashboard summary is available right now." />
      ) : null}
    </div>
  );
}
