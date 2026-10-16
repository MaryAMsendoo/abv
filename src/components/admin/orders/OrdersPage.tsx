"use client";

import { useMemo, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { Pagination, paginate } from "@/components/admin/ui/Pagination";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/admin/ui/StatusBadges";
import { OrderPreviewSheet } from "@/components/admin/orders/OrderPreviewSheet";
import { useAdminState } from "@/context/AdminState";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import type { AdminOrderStatus } from "@/data/admin/types";

const PAGE_SIZE = 8;
const ALL = "all";

export function OrdersPage() {
  const { orders } = useAdminState();
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState<AdminOrderStatus | typeof ALL>(ALL);
  const [method, setMethod] = useState(ALL);
  const [page, setPage] = useState(1);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();

    return orders.filter((order) => {
      if (status !== ALL && order.status !== status) return false;
      if (method !== ALL && order.paymentMethod !== method) return false;
      if (!needle) return true;

      return (
        order.orderNumber.toLowerCase().includes(needle) ||
        order.customerName.toLowerCase().includes(needle) ||
        order.contactEmail.toLowerCase().includes(needle)
      );
    });
  }, [method, orders, status, term]);

  const visible = paginate(filtered, page, PAGE_SIZE);
  const preview = orders.find((order) => order.id === previewId) ?? null;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Orders"
        description="Open an order for its delivery details, or move a processing order to its final state."
        action={
          <ButtonLink href="/admin/payments" variant="outline">
            Payment view
          </ButtonLink>
        }
      />

      <DataNotice>
        These are admin-side sample orders. Storefront orders a visitor places live in that
        browser only, and their customer contact details are stripped before saving, so the two
        sets are deliberately not the same records.
      </DataNotice>

      <FilterBar
        onSearchChange={(value) => {
          setTerm(value);
          setPage(1);
        }}
        resultLabel={`${filtered.length} of ${orders.length} orders match`}
        searchId="order-search"
        searchLabel="Search orders"
        searchPlaceholder="Order number or customer"
        searchValue={term}
      >
        <Select
          id="status-filter"
          label="Status"
          onChange={(event) => {
            setStatus(event.target.value as AdminOrderStatus | typeof ALL);
            setPage(1);
          }}
          value={status}
        >
          <option value={ALL}>Any status</option>
          <option value="processing">Processing</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        <Select
          id="method-filter"
          label="Payment choice"
          onChange={(event) => {
            setMethod(event.target.value);
            setPage(1);
          }}
          value={method}
        >
          <option value={ALL}>Either choice</option>
          <option value="card">Card</option>
          <option value="cash-on-delivery">Cash on delivery</option>
        </Select>
      </FilterBar>

      <DataTable
        caption="Orders held in the admin records"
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
            render: (order) => (
              <div className="min-w-0">
                <a
                  className="text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                  href={`/admin/customers/${order.customerId}`}
                >
                  {order.customerName}
                </a>
                <p className="truncate text-xs text-muted">{order.contactEmail}</p>
              </div>
            ),
          },
          {
            hideBelow: "md",
            id: "placed",
            header: "Placed at",
            render: (order) => (
              <span className="text-muted">{formatDateTime(order.createdAt)}</span>
            ),
          },
          {
            hideBelow: "sm",
            id: "items",
            header: "Units",
            cellClass: "tabular-nums",
            render: (order) =>
              order.lines.reduce((sum, line) => sum + line.quantity, 0),
          },
          {
            hideBelow: "lg",
            id: "method",
            header: "Payment",
            render: (order) => (
              <div className="grid gap-1">
                <span className="text-sm text-foreground">
                  {order.paymentMethod === "card" ? "Card" : "Cash on delivery"}
                </span>
                <PaymentStatusBadge />
              </div>
            ),
          },
          {
            id: "status",
            header: "Status",
            render: (order) => <OrderStatusBadge status={order.status} />,
          },
          {
            id: "total",
            header: "Total",
            cellClass: "font-semibold tabular-nums",
            render: (order) => formatNaira(order.total),
          },
          {
            id: "preview",
            header: "Details",
            headerClass: "text-right",
            cellClass: "text-right",
            render: (order) => (
              <button
                className="inline-flex min-h-9 items-center rounded-md border border-border px-3 text-xs font-semibold text-foreground hover:bg-surface"
                onClick={() => setPreviewId(order.id)}
                type="button"
              >
                Preview
              </button>
            ),
          },
        ]}
        emptyState={
          <EmptyState
            description="No order matches this search and filter combination."
            title="No orders match those filters"
          />
        }
        rowKey={(order) => order.id}
        rows={visible}
      />

      <Pagination
        label="orders"
        onPageChange={setPage}
        page={page}
        pageSize={PAGE_SIZE}
        total={filtered.length}
      />

      <OrderPreviewSheet onClose={() => setPreviewId(null)} order={preview} />
    </div>
  );
}
