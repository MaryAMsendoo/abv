"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { Modal } from "@/components/admin/ui/Modal";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/admin/ui/StatusBadges";
import { useAdminState } from "@/context/AdminState";
import { formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import type { AdminOrderRecord, AdminOrderStatus } from "@/data/admin/types";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium text-foreground">{value}</dd>
    </div>
  );
}

export function OrderPreviewSheet({
  order,
  onClose,
}: {
  order: AdminOrderRecord | null;
  onClose: () => void;
}) {
  const { setOrderStatus } = useAdminState();
  const [pending, setPending] = useState<AdminOrderStatus | null>(null);

  return (
    <>
      <Modal
        eyebrow="Order"
        description={order ? `Placed ${formatDateTime(order.createdAt)}` : undefined}
        onClose={onClose}
        open={order !== null}
        title={order?.orderNumber ?? "Order"}
        variant="sheet"
        footer={
          order && (
            <>
              <ButtonLink href={`/admin/orders/${order.id}`} variant="outline">
                Full detail
              </ButtonLink>
              {order.status === "processing" ? (
                <>
                  <Button onClick={() => setPending("cancelled")} variant="outline">
                    Cancel order
                  </Button>
                  <Button onClick={() => setPending("delivered")}>Mark delivered</Button>
                </>
              ) : (
                <span className="text-sm text-muted">
                  {order.status === "delivered" ? "Delivered" : "Cancelled"} — finalised
                </span>
              )}
            </>
          )
        }
      >
        {order && (
          <div className="grid gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge />
              <span className="text-sm text-muted">
                {order.paymentMethod === "card" ? "Card" : "Cash on delivery"}
              </span>
            </div>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
                Customer
              </h3>
              <dl className="mt-3 grid gap-2">
                <Row label="Name" value={order.customerName} />
                <Row label="Email" value={<span className="break-all">{order.contactEmail}</span>} />
                <Row label="Phone" value={order.delivery.phone} />
              </dl>
              <a
                className="mt-3 inline-block text-sm font-semibold text-brand-copper underline-offset-4 hover:underline"
                href={`/admin/customers/${order.customerId}`}
              >
                View customer record
              </a>
            </section>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
                Delivery
              </h3>
              <address className="mt-3 grid gap-0.5 text-sm not-italic leading-6 text-foreground">
                <span>{order.delivery.street}</span>
                <span>
                  {order.delivery.city}, {order.delivery.state}
                </span>
              </address>
            </section>

            <section>
              <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
                Lines
              </h3>
              <ul className="mt-3 grid gap-3">
                {order.lines.map((line) => (
                  <li className="flex items-center gap-3" key={`${line.productId}-${line.quantity}`}>
                    <img
                      alt=""
                      className="size-11 shrink-0 rounded-md border border-border bg-surface object-contain"
                      src={line.image}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{line.name}</p>
                      <p className="text-xs text-muted">
                        {line.quantity} × {formatNaira(line.unitPrice)}
                        {Object.entries(line.variants)
                          .map(([name, value]) => ` · ${name}: ${value}`)
                          .join("")}
                      </p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                      {formatNaira(line.unitPrice * line.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-lg border border-border bg-surface-subtle p-4">
              <dl className="grid gap-2">
                <Row label="Subtotal" value={formatNaira(order.subtotal)} />
                <Row label="Delivery" value={formatNaira(order.deliveryFee)} />
                <div className="border-t border-border pt-2">
                  <Row label="Total" value={<strong>{formatNaira(order.total)}</strong>} />
                </div>
              </dl>
            </section>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        confirmLabel={pending === "cancelled" ? "Cancel order" : "Mark delivered"}
        description={
          pending === "cancelled"
            ? `${order?.orderNumber ?? "This order"} will be recorded as cancelled and excluded from value totals.`
            : `${order?.orderNumber ?? "This order"} will be recorded as delivered. Delivered orders cannot be changed again.`
        }
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (order && pending) setOrderStatus(order.id, pending);
          setPending(null);
          onClose();
        }}
        open={pending !== null}
        title={pending === "cancelled" ? "Cancel this order?" : "Mark this order delivered?"}
        tone={pending === "cancelled" ? "secondary" : "primary"}
      />
    </>
  );
}
