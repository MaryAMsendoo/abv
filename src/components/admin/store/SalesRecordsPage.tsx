"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { Modal } from "@/components/admin/ui/Modal";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import { fetchSalesRecords, type Channel, type SaleRecord, type SalesRecords } from "@/services/salesReportsApi";
import { fetchPosTerminals, fetchStoreReceipt, type PosTerminal, type StoreReceipt } from "@/services/storeSalesApi";
import { ChannelBadge, ChannelTabs, DateFilter, ExportButtons, rangeFor } from "./ReportBits";
import { dateTimeOf, naira, PaymentBadges, Receipt, ReceiptActions, type PaymentBadgeInput } from "./StoreBits";

const PAGE_SIZE = 25;

function badgesFor(sale: SaleRecord): PaymentBadgeInput[] {
  if (sale.channel === "in_store") {
    return sale.payments.map((payment) => ({ method: payment.method, amountKobo: payment.amountKobo, terminal: payment.terminal, reference: payment.reference }));
  }
  return [{ method: sale.paymentMethod === "in_store" ? "cash" : sale.paymentMethod }];
}

export function SalesRecordsPage() {
  const [range, setRange] = useState(() => rangeFor("30"));
  const [channel, setChannel] = useState<Channel>("all");
  const [method, setMethod] = useState("all");
  const [searchValue, setSearchValue] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [terminals, setTerminals] = useState<PosTerminal[]>([]);
  const [result, setResult] = useState<SalesRecords | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [receipt, setReceipt] = useState<{ sale: SaleRecord; receipt: StoreReceipt | null; error: string } | null>(null);

  useEffect(() => {
    // Only staff who sell or manage terminals can list them; others filter by "POS (any)".
    fetchPosTerminals().then(setTerminals).catch(() => setTerminals([]));
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchValue.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchValue]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const isTerminal = method.startsWith("terminal:");
    fetchSalesRecords({
      from: range.from,
      to: range.to,
      channel,
      method: isTerminal ? "all" : method,
      ...(isTerminal ? { terminalId: method.slice("terminal:".length) } : {}),
      search,
      page,
      limit: PAGE_SIZE,
    })
      .then((next) => active && setResult(next))
      .catch((requestError: unknown) => active && setError(requestError instanceof Error ? requestError.message : "Couldn't load the sales."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [range, channel, method, search, page, retry]);

  function openReceipt(sale: SaleRecord) {
    setReceipt({ sale, receipt: null, error: "" });
    fetchStoreReceipt(sale.orderId)
      .then((loaded) => setReceipt((current) => (current?.sale.orderId === sale.orderId ? { ...current, receipt: loaded } : current)))
      .catch((requestError: unknown) =>
        setReceipt((current) =>
          current?.sale.orderId === sale.orderId
            ? { ...current, error: requestError instanceof Error ? requestError.message : "Couldn't load the receipt." }
            : current,
        ),
      );
  }

  const summary = result?.summary;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-6">
      <PageHeading
        action={
          <ExportButtons
            path="/admin/sales/export"
            query={{
              from: range.from,
              to: range.to,
              channel,
              method: method.startsWith("terminal:") ? "all" : method,
              terminalId: method.startsWith("terminal:") ? method.slice("terminal:".length) : undefined,
              search,
            }}
          />
        }
        description="Every sale in one place: online orders (Paystack or bank transfer) and sales made at the shop (cash or POS)."
        eyebrow="Store sales"
        title="Sales records"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChannelTabs onChange={(next) => { setChannel(next); setPage(1); }} value={channel} />
        <DateFilter onChange={(next) => { setRange(next); setPage(1); }} value={range} />
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
        <label className="grid gap-1.5 text-sm font-medium" htmlFor="sales-search">
          Search
          <input
            className="min-h-11 w-full rounded-md border border-border bg-surface px-4 text-sm focus:border-brand-copper focus:bg-white"
            id="sales-search"
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Sale number, customer, phone or item"
            value={searchValue}
          />
        </label>
        <Select id="sales-method" label="Payment" onChange={(event) => { setMethod(event.target.value); setPage(1); }} value={method}>
          <option value="all">All payments</option>
          <optgroup label="Online">
            <option value="paystack">Paystack</option>
            <option value="bank_transfer">Bank transfer</option>
            <option value="cash_on_delivery">Cash on delivery (old orders)</option>
          </optgroup>
          <optgroup label="In-store">
            <option value="cash">Cash</option>
            <option value="pos">POS (any terminal)</option>
            {terminals.map((terminal) => (
              <option key={terminal.id} value={`terminal:${terminal.id}`}>
                {terminal.name} · {terminal.location}
              </option>
            ))}
          </optgroup>
        </Select>
      </div>

      {summary && (
        <StatGrid>
          <StatCard hint={`${summary.sales} sale${summary.sales === 1 ? "" : "s"}`} label="Total" value={naira(summary.totalKobo)} />
          <StatCard hint={`${summary.inStoreSales} at the shop`} label="In-store" value={naira(summary.inStoreKobo)} />
          <StatCard hint="Sold beyond the recorded stock" label="Flagged" value={String(summary.flagged)} />
          <StatCard hint="At the till or by coupon" label="Discounts" value={naira(summary.discountKobo)} />
        </StatGrid>
      )}

      {error ? (
        <EmptyState action={<Button onClick={() => setRetry((current) => current + 1)} variant="outline">Try again</Button>} description={error} title="Sales didn't load" />
      ) : loading && !result ? (
        <div aria-busy className="h-64 animate-pulse rounded-lg bg-border/60" />
      ) : (
        <>
          <DataTable
            caption="Sales"
            columns={[
              {
                id: "number",
                header: "Sale",
                render: (sale) =>
                  sale.channel === "in_store" ? (
                    <button className="whitespace-nowrap font-semibold text-brand-copper hover:underline" onClick={() => openReceipt(sale)} type="button">
                      {sale.orderNumber}
                    </button>
                  ) : (
                    <Link className="whitespace-nowrap font-semibold text-brand-copper hover:underline" href={`/admin/orders/${sale.orderId}`}>
                      {sale.orderNumber}
                    </Link>
                  ),
              },
              { id: "at", header: "Date", hideBelow: "md", render: (sale) => dateTimeOf(sale.soldAt) },
              { id: "channel", header: "Channel", render: (sale) => <ChannelBadge channel={sale.channel} /> },
              {
                id: "customer",
                header: "Customer",
                hideBelow: "sm",
                render: (sale) => (
                  <div>
                    <p>{sale.customerName}</p>
                    {sale.servedBy && <p className="text-xs text-muted">Served by {sale.servedBy}</p>}
                  </div>
                ),
              },
              { id: "items", header: "Items", hideBelow: "lg", render: (sale) => <span className="line-clamp-2">{sale.items}</span> },
              { id: "pay", header: "Paid by", render: (sale) => <PaymentBadges payments={badgesFor(sale)} showAmounts /> },
              { id: "total", header: "Total", cellClass: "tabular-nums font-semibold whitespace-nowrap", render: (sale) => naira(sale.totalKobo) },
              {
                id: "flags",
                header: "",
                render: (sale) => (
                  <span className="flex flex-wrap gap-1">
                    {sale.flagged && <span className="rounded-full bg-warning/15 px-2 py-0.5 text-xs font-semibold text-[#70581c]">Stock</span>}
                    {sale.discountKobo > 0 && (
                      <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold" title={sale.discountReason ?? undefined}>
                        Discount
                      </span>
                    )}
                    {sale.paymentStatus === "partially_refunded" && <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold">Part refunded</span>}
                  </span>
                ),
              },
            ]}
            emptyState={<EmptyState description="No sales match these dates and filters." title="No sales" />}
            rowKey={(sale) => sale.orderId}
            rows={result?.data ?? []}
          />
          {result && result.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-muted">Page {page} of {result.pagination.totalPages}</p>
              <div className="flex gap-2">
                <Button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} variant="outline">Previous</Button>
                <Button disabled={page >= result.pagination.totalPages} onClick={() => setPage((current) => current + 1)} variant="outline">Next</Button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal onClose={() => setReceipt(null)} open={Boolean(receipt)} size="md" title={receipt ? `Sale ${receipt.sale.orderNumber}` : "Sale"}>
        {receipt && (
          <div className="grid gap-4">
            {receipt.sale.discountReason && <p className="text-sm text-muted">Discount reason: {receipt.sale.discountReason}</p>}
            {receipt.error ? (
              <p className="text-sm text-danger" role="alert">{receipt.error}</p>
            ) : !receipt.receipt ? (
              <p className="text-sm text-muted" role="status">Loading…</p>
            ) : (
              <>
                <Receipt receipt={receipt.receipt} />
                <ReceiptActions receipt={receipt.receipt} />
              </>
            )}
            <Link className="text-sm font-semibold text-brand-copper" href={`/admin/orders/${receipt.sale.orderId}`}>Open the order page →</Link>
          </div>
        )}
      </Modal>
    </div>
  );
}
