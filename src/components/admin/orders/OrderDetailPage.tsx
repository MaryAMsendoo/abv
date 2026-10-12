"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/admin/ui/StatusBadges";
import { useAdminState } from "@/context/AdminState";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import type { AdminOrderStatus } from "@/data/admin/types";

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { orders, customers, setOrderStatus } = useAdminState();
  const [pending, setPending] = useState<AdminOrderStatus | null>(null);

  const order = orders.find((entry) => entry.id === id);
  const customer = customers.find((entry) => entry.id === order?.customerId);

  if (!order) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
        <PageHeading eyebrow="Store management" title="Order" />
        <EmptyState
          action={
            <ButtonLink href="/admin/orders" variant="outline">
              Back to orders
            </ButtonLink>
          }
          description="This order is not in the current admin session records."
          title="Order not found"
        />
      </div>
    );
  }

  const items = order.lines.reduce((sum, line) => sum + line.quantity, 0);
  const finalised = order.status !== "processing";

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        description={`Placed ${formatDateTime(order.createdAt)}`}
        eyebrow="Store management"
        title={order.orderNumber}
        action={
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/admin/orders" variant="outline">
              Back to orders
            </ButtonLink>
            {order.status === "processing" ? (
              <>
                <Button onClick={() => setPending("delivered")}>Mark delivered</Button>
                <Button
                  onClick={() => setPending("cancelled")}
                  variant="outline"
                >
                  Cancel order
                </Button>
              </>
            ) : (
              <Button disabled>
                {order.status === "delivered" ? "Delivered" : "Cancelled"}
              </Button>
            )}
          </div>
        }
      />

      {finalised && (
        <DataNotice>
          This order reached a final state, so no further status change is possible. The same
          rule the storefront enforces is applied here.
        </DataNotice>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
            Summary
          </h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Status</dt>
              <dd>
                <OrderStatusBadge status={order.status} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Items</dt>
              <dd className="font-semibold tabular-nums text-foreground">{items}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Subtotal</dt>
              <dd className="tabular-nums text-foreground">{formatNaira(order.subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Delivery</dt>
              <dd className="tabular-nums text-foreground">{formatNaira(order.deliveryFee)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
              <dt className="font-semibold text-foreground">Total</dt>
              <dd className="font-semibold tabular-nums text-foreground">
                {formatNaira(order.total)}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
            Customer
          </h2>
          <p className="mt-4 text-lg font-semibold text-foreground">{order.customerName}</p>
          <dl className="mt-3 grid gap-3 text-sm">
            <div>
              <dt className="text-muted">Email</dt>
              <dd className="break-all text-foreground">{order.contactEmail}</dd>
            </div>
            <div>
              <dt className="text-muted">Sample record</dt>
              <dd className="text-foreground">
                {customer ? `Joined ${formatDateTime(customer.joinedAt)}` : "Not in directory"}
              </dd>
            </div>
          </dl>
          <div className="mt-5">
            <ButtonLink href={`/admin/customers/${order.customerId}`} variant="outline">
              Open customer
            </ButtonLink>
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
            Payment
          </h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Chosen method</dt>
              <dd className="font-semibold text-foreground">
                {order.paymentMethod === "card" ? "Card" : "Cash on delivery"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted">Processed</dt>
              <dd>
                <PaymentStatusBadge />
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-5 text-muted">
            This prototype records the shopper&rsquo;s choice only. Nothing is charged and no
            gateway is connected, so the status stays &ldquo;not processed&rdquo;.
          </p>
        </Card>
      </div>

      <Card>
        <h2 className="text-lg font-semibold text-foreground">Delivery address</h2>
        <address className="mt-3 grid gap-1 text-sm not-italic leading-6 text-foreground">
          <span className="font-semibold">{order.delivery.fullName}</span>
          <span>{order.delivery.street}</span>
          <span>
            {order.delivery.city}, {order.delivery.state}
          </span>
          <span>{order.delivery.phone}</span>
        </address>
      </Card>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">Order lines</h2>
          <Badge tone="neutral">{order.lines.length} line items</Badge>
        </div>
        <DataTable
          caption="Items included in this order"
          columns={[
            {
              id: "product",
              header: "Product",
              render: (line) => (
                <div className="flex items-center gap-3">
                  <img
                    alt=""
                    className="size-11 shrink-0 rounded-md border border-border bg-surface object-contain"
                    src={line.image}
                  />
                  <div className="min-w-0">
                    <a
                      className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                      href={`/admin/products/${line.productId}`}
                    >
                      {line.name}
                    </a>
                    {Object.keys(line.variants).length > 0 && (
                      <p className="truncate text-xs text-muted">
                        {Object.entries(line.variants)
                          .map(([name, value]) => `${name}: ${value}`)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                </div>
              ),
            },
            {
              id: "unit",
              header: "Unit price",
              cellClass: "tabular-nums",
              render: (line) => formatNaira(line.unitPrice),
            },
            {
              id: "quantity",
              header: "Quantity",
              cellClass: "tabular-nums",
              render: (line) => line.quantity,
            },
            {
              id: "line",
              header: "Line total",
              cellClass: "text-right font-semibold tabular-nums",
              render: (line) => formatNaira(line.unitPrice * line.quantity),
            },
          ]}
          footer={
            <tr>
              <td className="px-4 py-3" colSpan={3}>
                <span className="font-semibold text-foreground">Order total</span>
                <span className="ml-2 text-muted">
                  includes {formatNaira(order.deliveryFee)} delivery
                </span>
              </td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                {formatNaira(order.total)}
              </td>
            </tr>
          }
          rowKey={(line) => `${line.productId}-${JSON.stringify(line.variants)}`}
          rows={order.lines}
        />
      </section>

      <ConfirmDialog
        confirmLabel={pending === "cancelled" ? "Cancel order" : "Mark delivered"}
        description={
          pending === "cancelled"
            ? `${order.orderNumber} will be recorded as cancelled and excluded from value totals.`
            : `${order.orderNumber} will be recorded as delivered. Delivered orders cannot be changed again.`
        }
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) setOrderStatus(order.id, pending);
          setPending(null);
        }}
        open={pending !== null}
        title={pending === "cancelled" ? "Cancel this order?" : "Mark this order delivered?"}
        tone={pending === "cancelled" ? "secondary" : "primary"}
      />
    </div>
  );
}
