"use client";

import { useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataTable, TableRowLink } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { Pagination, paginate } from "@/components/admin/ui/Pagination";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/ui/StatusBadges";
import { OrderPreviewSheet } from "@/components/admin/orders/OrderPreviewSheet";
import { useAdminState } from "@/context/AdminState";
import { formatDateTime } from "@/data/admin/format";
import { ORDER_STATUS_LABEL } from "@/data/admin/selectors";
import { formatNaira } from "@/lib/currency";
import type { AdminOrderStatus, AdminPaymentMethod } from "@/data/admin/types";

const PAGE_SIZE = 8;

const ALL = "all";

const METHODS: AdminPaymentMethod[] = ["card", "cash-on-delivery"];

const STATUSES: AdminOrderStatus[] = ["processing", "delivered", "cancelled"];

const METHOD_LABEL: Record<AdminPaymentMethod, string> = {
  card: "Card",
  "cash-on-delivery": "Cash on delivery",
};

export function PaymentsPage() {
  const { orders } = useAdminState();
  const [term, setTerm] = useState("");
  const [method, setMethod] = useState<string>(ALL);
  const [status, setStatus] = useState<string>(ALL);
  const [page, setPage] = useState(1);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();

    return orders.filter((order) => {
      if (method !== ALL && order.paymentMethod !== method) return false;
      if (status !== ALL && order.status !== status) return false;
      if (!needle) return true;

      return (
        order.orderNumber.toLowerCase().includes(needle) ||
        order.customerName.toLowerCase().includes(needle)
      );
    });
  }, [method, orders, status, term]);

  const visible = paginate(filtered, page, PAGE_SIZE);
  const preview = orders.find((order) => order.id === previewId) ?? null;

  const shownValue = filtered.reduce((sum, order) => sum + order.total, 0);

  function totalsFor(value: AdminPaymentMethod) {
    const rows = filtered.filter((order) => order.paymentMethod === value);

    return {
      count: rows.length,
      value: rows.reduce((sum, order) => sum + order.total, 0),
    };
  }

  const cardTotals = totalsFor("card");
  const codTotals = totalsFor("cash-on-delivery");

  function resetFilters() {
    setTerm("");
    setMethod(ALL);
    setStatus(ALL);
    setPage(1);
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Payments"
        description="Read-only view of the payment method chosen on each local order, with the order status beside it."
        action={
          <ButtonLink href="/admin/orders" variant="outline">
            All orders
          </ButtonLink>
        }
      />

      <DataNotice tone="warning">
        No money moves in this prototype. There is no payment provider, no transaction record and
        no refund path, so no order here can be charged, captured or marked paid. Every order keeps
        the payment status Not processed; this page only reports the method selected at checkout.
      </DataNotice>

      <StatGrid>
        <StatCard
          hint={`${formatNaira(cardTotals.value)} in amounts shown`}
          label="Card orders"
          value={`${cardTotals.count}`}
        />
        <StatCard
          hint={`${formatNaira(codTotals.value)} in amounts shown`}
          label="Cash on delivery"
          value={`${codTotals.count}`}
        />
        <StatCard
          hint={`of ${orders.length} orders on file`}
          label="Orders listed"
          value={`${filtered.length}`}
        />
        <StatCard
          hint="Displayed total only. Nothing in this figure has been settled."
          label="Amount shown"
          value={formatNaira(shownValue)}
        />
      </StatGrid>

      <FilterBar
        onSearchChange={(value) => {
          setTerm(value);
          setPage(1);
        }}
        resultLabel={`${filtered.length} of ${orders.length} orders match`}
        searchId="payment-search"
        searchLabel="Search orders"
        searchPlaceholder="Order number or customer"
        searchValue={term}
      >
        <Select
          id="method-filter"
          label="Method"
          onChange={(event) => {
            setMethod(event.target.value);
            setPage(1);
          }}
          value={method}
        >
          <option value={ALL}>All methods</option>
          {METHODS.map((entry) => (
            <option key={entry} value={entry}>
              {METHOD_LABEL[entry]}
            </option>
          ))}
        </Select>
        <Select
          id="order-status-filter"
          label="Order status"
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          value={status}
        >
          <option value={ALL}>Any status</option>
          {STATUSES.map((entry) => (
            <option key={entry} value={entry}>
              {ORDER_STATUS_LABEL[entry]}
            </option>
          ))}
        </Select>
      </FilterBar>

      <DataTable
        caption="Payment method and status recorded on local admin orders"
        columns={[
          {
            id: "order",
            header: "Order",
            render: (order) => (
              <div className="min-w-0">
                <TableRowLink href={`/admin/orders/${order.id}`}>
                  {order.orderNumber}
                </TableRowLink>
                <p className="text-xs text-muted">{formatDateTime(order.createdAt)}</p>
              </div>
            ),
          },
          {
            id: "customer",
            header: "Customer",
            render: (order) => (
              <div className="min-w-0">
                <p className="font-medium text-foreground">{order.customerName}</p>
                <p className="truncate text-xs text-muted">{order.contactEmail}</p>
              </div>
            ),
          },
          {
            id: "amount",
            header: "Amount due",
            cellClass: "tabular-nums",
            render: (order) => formatNaira(order.total),
          },
          {
            id: "method",
            header: "Selected method",
            render: (order) => METHOD_LABEL[order.paymentMethod],
          },
          {
            id: "status",
            header: "Order status",
            render: (order) => <OrderStatusBadge status={order.status} />,
          },
          {
            id: "payment",
            header: "Payment",
            render: () => <PaymentStatusBadge />,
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
            description="Clear the search term or choose another method to see more orders."
            title="No orders match those filters"
            action={
              <Button onClick={resetFilters} variant="outline">
                Reset filters
              </Button>
            }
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
