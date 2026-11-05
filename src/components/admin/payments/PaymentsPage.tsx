"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataTable, TableRowLink } from "@/components/admin/ui/DataTable";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { Pagination } from "@/components/admin/ui/Pagination";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { fetchAdminOrders, type AdminOrdersResponse } from "@/services/adminOrdersApi";
import type { CustomerOrder } from "@/services/storefrontApi";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";

const PAGE_SIZE = 20;
const ALL = "all";

function paymentMethodLabel(method: CustomerOrder["paymentMethod"]) {
  if (method === "cash_on_delivery") return "Cash on delivery";
  if (method === "bank_transfer") return "Legacy bank transfer";
  return "Paystack";
}

function statusLabel(status: CustomerOrder["status"]) {
  return status.replaceAll("_", " ");
}

function paymentTone(status: CustomerOrder["paymentStatus"]): "success" | "warning" | "danger" | "neutral" {
  if (status === "paid") return "success";
  if (status === "failed") return "danger";
  if (status === "pending_verification") return "warning";
  return "neutral";
}

function paymentStatusLabel(status: CustomerOrder["paymentStatus"]) {
  return status.replaceAll("_", " ");
}

export function PaymentsPage() {
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState(ALL);
  const [method, setMethod] = useState(ALL);
  const [paymentStatus, setPaymentStatus] = useState(ALL);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<AdminOrdersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(term.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [term]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchAdminOrders({
      status: orderStatus,
      paymentMethod: method,
      paymentStatus,
      search,
      page,
      limit: PAGE_SIZE,
    })
      .then((response) => {
        if (active) setResult(response);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Payments could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderStatus, method, paymentStatus, search, page, retry]);

  const rows = result?.data ?? [];
  const total = result?.pagination.total ?? 0;
  const paidOnPage = rows.filter((order) => order.paymentStatus === "paid").length;
  const paidValueOnPage = rows
    .filter((order) => order.paymentStatus === "paid")
    .reduce((sum, order) => sum + order.totalKobo, 0);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Payments"
        description="Live payment status and method recorded on customer orders."
        action={<a className="inline-flex min-h-11 items-center rounded-md border border-border bg-white px-4 text-sm font-semibold text-foreground hover:bg-surface" href="/admin/reports">Payment reports</a>}
      />

      <p className="rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm leading-6 text-muted">
        Payments are settled only after Paystack verification or a recorded COD collection. Use the
        order detail page to review verification and collection records.
      </p>

      <StatGrid>
        <StatCard label="Matching orders" value={String(total)} hint="All matching records across result pages." />
        <StatCard label="Paid on this page" value={String(paidOnPage)} hint={`Current page only · ${formatNaira(paidValueOnPage / 100)}`} />
        <StatCard label="Page" value={`${page} / ${Math.max(result?.pagination.totalPages ?? 1, 1)}`} hint={`Up to ${PAGE_SIZE} orders per page.`} />
      </StatGrid>

      <FilterBar
        onSearchChange={setTerm}
        resultLabel={loading ? "Loading matching orders…" : `${rows.length} of ${total} orders on this page`}
        searchId="payment-search"
        searchLabel="Search orders"
        searchPlaceholder="Order number, customer, email, or phone"
        searchValue={term}
      >
        <Select
          id="payment-order-status-filter"
          label="Order status"
          onChange={(event) => {
            setOrderStatus(event.target.value);
            setPage(1);
          }}
          value={orderStatus}
        >
          <option value={ALL}>All order statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="rejected">Rejected</option>
          <option value="on_transit">In transit</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        <Select
          id="payment-method-filter"
          label="Method"
          onChange={(event) => {
            setMethod(event.target.value);
            setPage(1);
          }}
          value={method}
        >
          <option value={ALL}>All methods</option>
          <option value="paystack">Paystack</option>
          <option value="cash_on_delivery">Cash on delivery</option>
          <option value="bank_transfer">Legacy bank transfer</option>
        </Select>
        <Select
          id="payment-status-filter"
          label="Payment status"
          onChange={(event) => {
            setPaymentStatus(event.target.value);
            setPage(1);
          }}
          value={paymentStatus}
        >
          <option value={ALL}>All payment statuses</option>
          <option value="unpaid">Unpaid</option>
          <option value="pending_verification">Pending verification</option>
          <option value="paid">Paid / settled</option>
          <option value="failed">Failed</option>
        </Select>
      </FilterBar>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
          <span>{error}</span>
          <Button disabled={loading} onClick={() => setRetry((value) => value + 1)} variant="outline">Retry</Button>
        </div>
      )}
      {loading && !result ? (
        <p aria-live="polite" className="text-sm text-muted">Loading payment records…</p>
      ) : (
        <>
          <DataTable
            caption="Live order payment status"
            columns={[
              {
                id: "order",
                header: "Order",
                render: (order) => (
                  <div>
                    <TableRowLink href={`/admin/orders/${order.id}`}>{order.orderNumber}</TableRowLink>
                    <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
                  </div>
                ),
              },
              {
                id: "customer",
                header: "Customer",
                render: (order) => (
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{order.recipientNameSnapshot}</p>
                    <p className="truncate text-xs text-muted">{order.recipientEmailSnapshot ?? order.recipientPhoneSnapshot}</p>
                  </div>
                ),
              },
              {
                id: "amount",
                header: "Order total",
                cellClass: "tabular-nums",
                render: (order) => formatNaira(order.totalKobo / 100),
              },
              {
                id: "method",
                header: "Method",
                render: (order) => paymentMethodLabel(order.paymentMethod),
              },
              {
                id: "status",
                header: "Order status",
                render: (order) => <span className="capitalize">{statusLabel(order.status)}</span>,
              },
              {
                id: "payment",
                header: "Payment",
                render: (order) => (
                  <Badge tone={paymentTone(order.paymentStatus)}>
                    {paymentStatusLabel(order.paymentStatus)}
                  </Badge>
                ),
              },
            ]}
            emptyState={
              <EmptyState
                title="No matching payments"
                description="Change the filters or search term to find other order payment records."
                action={<Button onClick={() => { setTerm(""); setSearch(""); setOrderStatus(ALL); setMethod(ALL); setPaymentStatus(ALL); setPage(1); }} variant="outline">Reset filters</Button>}
              />
            }
            rowKey={(order) => order.id}
            rows={rows}
          />
          <Pagination
            label="orders"
            onPageChange={setPage}
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
          />
        </>
      )}
    </div>
  );
}
