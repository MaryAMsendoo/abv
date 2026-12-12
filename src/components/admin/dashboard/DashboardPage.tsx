"use client";

import { orderStatusLabel } from "@/lib/status-labels";
import { useEffect, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { MyTillNotice } from "@/components/admin/profile/MyTillNotice";
import { ApprovalsNotice } from "@/components/admin/store/ApprovalsNotice";
import { ContactNotice } from "@/components/admin/contact/ContactNotice";
import { TodayProfit } from "@/components/admin/dashboard/TodayProfit";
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
import Link from "next/link";
import { useAuth } from "@/context/auth-context";

function defaultRange(): AdminDateRange {
  const to = new Date().toISOString().slice(0, 10);
  const from = new Date(Date.parse(`${to}T00:00:00.000Z`) - 29 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return { from, to };
}

function orderStatusTone(status: string): "brand" | "success" | "danger" | "neutral" {
  if (status === "delivered") return "success";
  if (status === "cancelled" || status === "rejected") return "danger";
  if (status === "pending" || status === "on_transit") return "brand";
  return "neutral";
}

/** Pages a staff member without sales figures can jump to, by permission. */
const SHORTCUTS: Array<{ href: string; label: string; hint: string; permission: string }> = [
  { href: "/admin/store/sell", label: "New sale", hint: "Record a sale in the shop", permission: "store_sales.record" },
  { href: "/admin/store/till", label: "Till", hint: "Open or close your till", permission: "store_sales.record" },
  { href: "/admin/store/till#stock-check", label: "Stock check", hint: "Count the shelf", permission: "inventory.read" },
  { href: "/admin/inventory", label: "Stock", hint: "Stock levels and corrections", permission: "inventory.read" },
  { href: "/admin/inventory/labels", label: "Labels", hint: "Print price-free labels", permission: "inventory.read" },
  { href: "/admin/products", label: "Products", hint: "Add and edit products", permission: "catalog.manage" },
  { href: "/admin/customers", label: "Customers", hint: "Find a customer", permission: "customers.read" },
  { href: "/admin/contact-messages", label: "Contact messages", hint: "Messages from the shop", permission: "contact_messages.read" },
];

/**
 * The Dashboard's figures need order access. Staff without it (for example
 * a seller who only handles stock) get their notices and shortcuts instead
 * of an error.
 */
export function DashboardPage() {
  const { account } = useAuth();
  if (account && !account.permissions.includes("orders.read")) {
    const mine = SHORTCUTS.filter((item) => account.permissions.includes(item.permission));
    return (
      <div className="mx-auto grid min-w-0 w-full max-w-[var(--content-width)] gap-8">
        <PageHeading description="Your notices and the pages you use." eyebrow="Overview" title={`Hello, ${account.fullName.split(" ")[0]}`} />
        <ContactNotice />
        <ApprovalsNotice />
        <MyTillNotice />
        {mine.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {mine.map((item) => (
              <li key={item.href}>
                <Link
                  className="grid gap-1 rounded-lg border border-border bg-white p-4 shadow-[var(--shadow-card)] transition-colors hover:border-brand-copper"
                  href={item.href}
                >
                  <span className="font-semibold text-foreground">{item.label} →</span>
                  <span className="text-sm text-muted">{item.hint}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  return <SalesDashboard />;
}

function SalesDashboard() {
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
          setError(requestError instanceof Error ? requestError.message : "The dashboard didn't load. Try again.");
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
  const bank = summary?.payments.bankTransfer ?? { settledOrders: 0, settledKobo: 0 };
  const cod = summary?.payments.cashOnDelivery;
  const settledKobo =
    (summary?.payments.paystack.settledKobo ?? 0) + bank.settledKobo + (cod?.collectedKobo ?? 0);
  const settledOrders =
    (summary?.payments.paystack.settledOrders ?? 0) + bank.settledOrders + (cod?.collectedOrders ?? 0);
  // Cash on delivery is switched off; only show it for old orders.
  const showCod = Boolean(cod && (cod.collectedKobo > 0 || cod.outstandingKobo > 0));

  return (
    <div className="mx-auto grid min-w-0 w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Overview"
        title="Dashboard"
        description="How the shop is doing for the dates you pick."
        action={<ButtonLink href="/admin/orders" variant="outline">See orders</ButtonLink>}
      />

      <ContactNotice />
      <ApprovalsNotice />
      <MyTillNotice />
      <TodayProfit />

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
          Sales only count money actually received (card or approved bank transfer). Refunded orders aren&apos;t counted.
        </p>
      </Card>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          <span>{error}</span>
          <Button disabled={loading} onClick={() => setRetry((value) => value + 1)} variant="outline">Retry</Button>
        </div>
      )}

      {loading && !summary ? (
        <Card><p aria-live="polite" className="text-sm text-muted">Loading…</p></Card>
      ) : summary ? (
        <>
          {loading && <p aria-live="polite" className="text-sm text-muted">Updating…</p>}
          <StatGrid>
            <StatCard
              label="Sales"
              value={formatNaira(settledKobo / 100)}
              hint={`From ${settledOrders} paid ${settledOrders === 1 ? "order" : "orders"}`}
            />
            <StatCard
              label="Orders"
              value={String(summary.orderCounts.total)}
              hint={`${summary.orderCounts.byStatus.pending} new · ${summary.orderCounts.byStatus.on_transit} on the way`}
            />
            <StatCard
              label="Customers"
              value={String(summary.customers.total)}
              hint={`${summary.customers.joinedInPeriod} new in these dates`}
            />
            <StatCard
              label="Products"
              value={String(summary.products.total)}
              hint={`${summary.products.published} in the shop · ${summary.products.draft} drafts`}
            />
          </StatGrid>

          <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card className="min-w-0">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-foreground">Sales by day</h2>
                <p className="text-sm text-muted">{formatNaira(settledKobo / 100)} in total</p>
              </div>
              <TrendChart
                points={points}
                summary={`Daily sales from ${summary.period.from} to ${summary.period.to}.`}
                valueLabel={(value) => `NGN ${Math.round(value / 1000)}k`}
              />
            </Card>
            <Card className="min-w-0">
              <h2 className="mb-5 text-lg font-semibold text-foreground">Money received</h2>
              <dl className="grid gap-4 text-sm">
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 sm:flex-nowrap">
                  <dt className="text-muted">Card (Paystack)</dt>
                  <dd className="break-all text-right font-semibold tabular-nums">{formatNaira(summary.payments.paystack.settledKobo / 100)}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 sm:flex-nowrap">
                  <dt className="text-muted">Bank transfer</dt>
                  <dd className="break-all text-right font-semibold tabular-nums">{formatNaira(bank.settledKobo / 100)}</dd>
                </div>
                {showCod && cod && (
                  <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 sm:flex-nowrap">
                    <dt className="text-muted">Cash on delivery (old orders)</dt>
                    <dd className="break-all text-right font-semibold tabular-nums">{formatNaira(cod.collectedKobo / 100)}</dd>
                  </div>
                )}
              </dl>
              <ButtonLink className="mt-5" href="/admin/payments" variant="outline">See payments</ButtonLink>
            </Card>
          </div>

          <div className="grid min-w-0 gap-6 2xl:grid-cols-2">
            <section className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground">Latest orders</h2>
                <ButtonLink href="/admin/orders" variant="outline">All orders</ButtonLink>
              </div>
              <DataTable
                caption="The 5 latest orders"
                columns={[
                  { id: "number", header: "Order", render: (row) => <TableRowLink href={`/admin/orders/${row.id}`}>{row.orderNumber}</TableRowLink> },
                  { id: "customer", header: "Customer", render: (row) => row.customerName },
                  { id: "status", header: "Status", render: (row) => <Badge tone={orderStatusTone(row.status)}>{orderStatusLabel(row.status)}</Badge> },
                  { id: "total", header: "Total", cellClass: "text-right font-semibold tabular-nums", render: (row) => formatNaira(row.totalKobo / 100) },
                ]}
                emptyState={<EmptyState title="No orders in these dates" description="New orders show up here." />}
                rowKey={(row) => row.id}
                rows={summary.recentOrders.slice(0, 5)}
              />
            </section>
            <section className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-foreground">Running low</h2>
                <ButtonLink href="/admin/inventory" variant="outline">See stock</ButtonLink>
              </div>
              <DataTable
                caption="Items at or below their low-stock level"
                columns={[
                  { id: "product", header: "Product", render: (row) => row.productName },
                  { id: "sku", header: "SKU", render: (row) => <span className="text-muted">{row.sku}</span> },
                  { id: "available", header: "Available", cellClass: "tabular-nums", render: (row) => row.available },
                  { id: "reorder", header: "Low at", cellClass: "tabular-nums", render: (row) => row.reorderPoint },
                ]}
                emptyState={<EmptyState title="Nothing is running low" description="Every item has more than its low-stock level." />}
                rowKey={(row) => row.variantId}
                rows={summary.lowStock.variants}
              />
              {summary.lowStock.totalVariants > summary.lowStock.variants.length && (
                <p className="mt-2 text-xs text-muted">
                  Showing {summary.lowStock.variants.length} of {summary.lowStock.totalVariants} items running low.
                </p>
              )}
            </section>
          </div>

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">Best sellers</h2>
              <Badge tone="neutral">Paid orders</Badge>
            </div>
            {summary.bestSellers.length === 0 ? (
              <EmptyState title="No sales yet" description="Your best-selling products show here once orders are paid." />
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
                      <p className="text-xs text-muted">{product.unitsSold} sold · {formatNaira(product.settledKobo / 100)}</p>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      ) : !error ? (
        <EmptyState title="Dashboard unavailable" description="Try again in a moment." />
      ) : null}
    </div>
  );
}
