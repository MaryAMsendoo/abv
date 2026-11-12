"use client";

import { orderStatusLabel, paymentStatusLabel } from "@/lib/status-labels";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import {
  fetchAdminOrders,
  type AdminOrdersFilter,
} from "@/services/adminOrdersApi";
import type { CustomerOrder } from "@/services/storefrontApi";
import { OrderItemPhotos } from "@/components/shared/OrderItemPhoto";

const PAGE_SIZE = 20;

const ORDER_STATUSES = [
  "pending",
  "accepted",
  "rejected",
  "cancelled",
  "on_transit",
  "delivered",
] as const;
const PAYMENT_STATUSES = [
  "unpaid",
  "pending_verification",
  "paid",
  "failed",
] as const;

function badgeTone(status: CustomerOrder["status"]): "brand" | "success" | "danger" | "warning" {
  if (status === "delivered") return "success";
  if (status === "rejected" || status === "cancelled") return "danger";
  if (status === "accepted" || status === "on_transit") return "brand";
  return "warning";
}

export function OrdersPage() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [searchValue, setSearchValue] = useState("");
  const [filters, setFilters] = useState<AdminOrdersFilter>({
    status: "all",
    paymentStatus: "all",
    paymentMethod: "all",
    search: "",
    page: 1,
    limit: PAGE_SIZE,
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((current) => ({
        ...current,
        search: searchValue.trim(),
        page: 1,
      }));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchValue]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchAdminOrders(filters)
      .then((response) => {
        if (!active) return;
        setOrders(response.data);
        setPagination(response.pagination);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load orders.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, retry]);

  function updateFilter(key: keyof AdminOrdersFilter, value: string) {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        description="Accept new orders, send them out and mark them delivered."
        eyebrow="Orders"
        title="Orders"
        action={<ButtonLink href="/admin" variant="outline">Dashboard</ButtonLink>}
      />

      <FilterBar
        onSearchChange={setSearchValue}
        resultLabel={`${loading ? "Loading" : orders.length} of ${pagination.total} orders`}
        searchId="order-search"
        searchLabel="Search orders"
        searchPlaceholder="Order number or customer"
        searchValue={searchValue}
      >
        <Select
          id="status-filter"
          label="Order status"
          onChange={(event) => updateFilter("status", event.target.value)}
          value={filters.status ?? "all"}
        >
          <option value="all">Any status</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>{orderStatusLabel(status)}</option>
          ))}
        </Select>
        <Select
          id="payment-status-filter"
          label="Payment status"
          onChange={(event) => updateFilter("paymentStatus", event.target.value)}
          value={filters.paymentStatus ?? "all"}
        >
          <option value="all">Any payment status</option>
          {PAYMENT_STATUSES.map((status) => (
            <option key={status} value={status}>{paymentStatusLabel(status)}</option>
          ))}
        </Select>
        <Select
          id="payment-method-filter"
          label="Payment method"
          onChange={(event) => updateFilter("paymentMethod", event.target.value)}
          value={filters.paymentMethod ?? "all"}
        >
          <option value="all">All methods</option>
          <option value="paystack">Paystack</option>
          <option value="cash_on_delivery">Cash on delivery</option>
          <option value="bank_transfer">Bank transfer (legacy)</option>
        </Select>
      </FilterBar>

      {error ? (
        <EmptyState
          action={<Button onClick={() => setRetry((current) => current + 1)} variant="outline">Try again</Button>}
          description={error}
          title="Orders unavailable"
        />
      ) : loading ? (
        <p aria-live="polite" className="py-8 text-center text-sm text-muted" role="status">
          Loading orders...
        </p>
      ) : (
        <>
          <DataTable
            caption="Production customer orders"
            columns={[
              {
                id: "order",
                header: "Order",
                render: (order) => (
                  <Link
                    className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                    href={`/admin/orders/${order.id}`}
                  >
                    {order.orderNumber}
                  </Link>
                ),
              },
              {
                id: "customer",
                header: "Customer",
                render: (order) => (
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{order.recipientNameSnapshot}</p>
                    <p className="truncate text-xs text-muted">
                      {order.recipientEmailSnapshot ?? order.recipientPhoneSnapshot}
                    </p>
                  </div>
                ),
              },
              {
                id: "placed",
                header: "Placed",
                hideBelow: "md",
                render: (order) => formatDateTime(order.createdAt),
              },
              {
                id: "units",
                header: "Units",
                hideBelow: "sm",
                cellClass: "tabular-nums",
                render: (order) => (
                  <span className="flex items-center gap-2">
                    <OrderItemPhotos items={order.items ?? []} max={3} />
                    {(order.items ?? []).reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                ),
              },
              {
                id: "method",
                header: "Payment",
                hideBelow: "lg",
                render: (order) => order.paymentMethod === "paystack"
                  ? "Paystack"
                  : order.paymentMethod === "cash_on_delivery"
                    ? "Cash on delivery"
                    : "Bank transfer",
              },
              {
                id: "paymentStatus",
                header: "Payment status",
                hideBelow: "lg",
                render: (order) => (
                  <Badge tone={order.paymentStatus === "paid" ? "success" : "warning"}>
                    {order.paymentStatus.replaceAll("_", " ")}
                  </Badge>
                ),
              },
              {
                id: "status",
                header: "Order status",
                render: (order) => (
                  <Badge tone={badgeTone(order.status)}>
                    {order.status.replaceAll("_", " ")}
                  </Badge>
                ),
              },
              {
                id: "total",
                header: "Total",
                cellClass: "font-semibold tabular-nums",
                render: (order) => formatNaira(order.totalKobo / 100),
              },
              {
                id: "action",
                header: "Action",
                cellClass: "text-right",
                render: (order) => (
                  <ButtonLink
                    className="!min-h-9 !px-3 !text-xs"
                    href={`/admin/orders/${order.id}`}
                    variant="outline"
                  >
                    Manage
                  </ButtonLink>
                ),
              },
            ]}
            emptyState={
              <EmptyState description="Try a different search or filter." title="No orders found" />
            }
            rowKey={(order) => order.id}
            rows={orders}
          />

          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted">
              Page {filters.page} of {Math.max(pagination.totalPages, 1)}
            </p>
            <div className="flex gap-2">
              <Button
                disabled={(filters.page ?? 1) <= 1}
                onClick={() => setFilters((current) => ({ ...current, page: (current.page ?? 1) - 1 }))}
                variant="outline"
              >
                Previous
              </Button>
              <Button
                disabled={(filters.page ?? 1) >= pagination.totalPages}
                onClick={() => setFilters((current) => ({ ...current, page: (current.page ?? 1) + 1 }))}
                variant="outline"
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
