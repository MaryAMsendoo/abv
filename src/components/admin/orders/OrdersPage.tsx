"use client";

import { useEffect, useMemo, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataTable } from "@/components/admin/ui/DataTable";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { Pagination, paginate } from "@/components/admin/ui/Pagination";
import { OrderStatusBadge } from "@/components/admin/ui/StatusBadges";
import { OrderPreviewSheet } from "@/components/admin/orders/OrderPreviewSheet";
import { useAdminState } from "@/context/AdminState";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import type { AdminOrderRecord, AdminOrderStatus } from "@/data/admin/types";
import { fetchAdminOrders } from "@/services/adminOrdersApi";
import type { CustomerOrder } from "@/services/storefrontApi";

const PAGE_SIZE = 8;
const ALL = "all";

function mapCustomerOrderToAdmin(order: CustomerOrder): AdminOrderRecord {
  const status: AdminOrderStatus =
    order.status === "delivered"
      ? "delivered"
      : order.status === "cancelled" || order.status === "rejected"
        ? "cancelled"
        : "processing";

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerId: order.userId,
    customerName: order.recipientNameSnapshot,
    contactEmail: order.recipientEmailSnapshot ?? "No email",
    createdAt: order.createdAt,
    status,
    paymentMethod: order.paymentMethod === "paystack" ? "card" : "cash-on-delivery",
    paymentStatus: "not-processed",
    subtotal: order.subtotalKobo / 100,
    deliveryFee: order.deliveryFeeKobo / 100,
    total: order.totalKobo / 100,
    lines: order.items.map((it) => ({
      productId: it.productId ?? it.id,
      name: it.productNameSnapshot,
      unitPrice: it.unitPriceKobo / 100,
      quantity: it.quantity,
      image: "/brand/logo.svg",
      variants: it.selectedOptionsSnapshot ?? {},
    })),
    delivery: {
      fullName: order.recipientNameSnapshot,
      street: order.streetSnapshot,
      city: order.citySnapshot,
      state: order.stateSnapshot,
      phone: order.recipientPhoneSnapshot,
    },
  };
}

export function OrdersPage() {
  const { orders: mockOrders } = useAdminState();
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState<string>(ALL);
  const [method, setMethod] = useState(ALL);
  const [page, setPage] = useState(1);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const [realOrders, setRealOrders] = useState<CustomerOrder[] | null>(null);
  const [totalRealOrders, setTotalRealOrders] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadRealOrders() {
      try {
        const response = await fetchAdminOrders({
          status: status === ALL ? undefined : status,
          paymentMethod: method === ALL ? undefined : method,
          search: term.trim() || undefined,
          page,
          limit: PAGE_SIZE,
        });

        if (active) {
          setRealOrders(response.data);
          setTotalRealOrders(response.pagination.total);
        }
      } catch {
        if (active) setRealOrders(null);
      }
    }

    void loadRealOrders();

    return () => {
      active = false;
    };
  }, [status, method, term, page]);

  const activeOrders: AdminOrderRecord[] = useMemo(() => {
    if (realOrders !== null && realOrders.length > 0) {
      return realOrders.map(mapCustomerOrderToAdmin);
    }
    return mockOrders;
  }, [realOrders, mockOrders]);

  const filtered = useMemo(() => {
    if (realOrders !== null && realOrders.length > 0) {
      return activeOrders;
    }

    const needle = term.trim().toLowerCase();
    return mockOrders.filter((order) => {
      if (status !== ALL && order.status !== status) return false;
      if (method !== ALL && order.paymentMethod !== method) return false;
      if (!needle) return true;

      return (
        order.orderNumber.toLowerCase().includes(needle) ||
        order.customerName.toLowerCase().includes(needle) ||
        order.contactEmail.toLowerCase().includes(needle)
      );
    });
  }, [realOrders, activeOrders, mockOrders, status, method, term]);

  const visible =
    realOrders !== null && realOrders.length > 0
      ? activeOrders
      : paginate(filtered, page, PAGE_SIZE);

  const preview = activeOrders.find((order) => order.id === previewId) ?? null;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        description="Review customer orders, verify payment screenshots, and manage order fulfillment."
        eyebrow="Store management"
        title="Orders"
        action={
          <ButtonLink href="/admin" variant="outline">
            Dashboard
          </ButtonLink>
        }
      />

      <FilterBar
        onSearchChange={(value) => {
          setTerm(value);
          setPage(1);
        }}
        resultLabel={`${realOrders ? totalRealOrders : filtered.length} orders`}
        searchId="order-search"
        searchLabel="Search orders"
        searchPlaceholder="Order number or customer"
        searchValue={term}
      >
        <Select
          id="status-filter"
          label="Status"
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          value={status}
        >
          <option value={ALL}>Any status</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="on_transit">On Transit</option>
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
          <option value={ALL}>All methods</option>
          <option value="paystack">Paystack</option>
          <option value="bank_transfer">Direct Bank Transfer</option>
        </Select>
      </FilterBar>

      <DataTable
        caption="Customer orders"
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
                <span className="font-medium text-foreground">{order.customerName}</span>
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
              <span className="text-xs font-medium text-foreground capitalize">
                {order.paymentMethod === "card" ? "Paystack" : "Bank Transfer"}
              </span>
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
            header: "Action",
            cellClass: "text-right",
            render: (order) => (
              <ButtonLink className="!min-h-9 !px-3 !text-xs" href={`/admin/orders/${order.id}`} variant="outline">
                Manage
              </ButtonLink>
            ),
          },
        ]}
        emptyState={
          <EmptyState
            description="No orders match your filter criteria."
            title="No orders found"
          />
        }
        rowKey={(order) => order.id}
        rows={visible}
      />

      <Pagination
        onPageChange={setPage}
        page={page}
        pageSize={PAGE_SIZE}
        total={realOrders ? totalRealOrders : filtered.length}
      />

      {preview && (
        <OrderPreviewSheet onClose={() => setPreviewId(null)} order={preview} />
      )}
    </div>
  );
}
