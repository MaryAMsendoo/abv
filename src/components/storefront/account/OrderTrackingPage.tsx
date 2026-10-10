"use client";

import Link from "next/link";
import { useState } from "react";
import { useStorefrontState } from "@/context/StorefrontState";
import { formatNaira } from "@/lib/currency";
import type { OrderStatus } from "@/types/order";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";

type OrderTrackingPageProps = {
  orderId: string;
};

const statusLabels: Record<OrderStatus, string> = {
  processing: "Processing",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const statusTones: Record<OrderStatus, "warning" | "success" | "danger"> = {
  processing: "warning",
  delivered: "success",
  cancelled: "danger",
};

export function OrderTrackingPage({ orderId }: OrderTrackingPageProps) {
  const { findOrder, isHydrated, updateOrderStatus } = useStorefrontState();
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const order = isHydrated ? findOrder(orderId) : undefined;

  if (!isHydrated) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <p aria-busy="true" className="text-sm text-muted">
            Loading order details…
          </p>
        </Container>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <PageHeading eyebrow="Customer account" title="Order not found" />
          <div className="mt-8">
            <EmptyState
              action={
                <ButtonLink href="/account/orders" variant="secondary">
                  View order history
                </ButtonLink>
              }
              description="Orders are available on the browser where they were placed."
              title="Order not found"
            />
          </div>
        </Container>
      </main>
    );
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description={`Order ${order.orderNumber}`}
          eyebrow="Customer account"
          title="Track order"
        />
        <p className="mt-4 text-xs leading-5 text-muted">
          Order status is saved in this browser and is not connected to a delivery carrier.
        </p>

        <section
          aria-labelledby="tracking-status-heading"
          className="mt-7 rounded-lg border border-border bg-white p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              className="text-lg font-semibold text-foreground"
              id="tracking-status-heading"
            >
              Current status
            </h2>
            <Badge tone={statusTones[order.status]}>
              {statusLabels[order.status]}
            </Badge>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted">
            {order.status === "processing" &&
              "This order is marked as processing."}
            {order.status === "delivered" &&
              "This order is marked as delivered."}
            {order.status === "cancelled" &&
              "This order is marked as cancelled."}
          </p>
          <p className="mt-4 text-sm text-muted">
            Placed{" "}
            {new Date(order.createdAt).toLocaleString("en-NG", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>

          {confirmingCancel && (
            <div
              className="mt-5 rounded-md border border-danger/30 bg-danger/5 p-4"
              role="group"
              aria-label={`Cancel order ${order.orderNumber}`}
            >
              <p className="text-sm font-medium text-foreground">
                Cancel this order?
              </p>
              <p className="mt-1 text-xs text-muted">
                Only processing orders can be cancelled.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    updateOrderStatus(order.id, "cancelled");
                    setConfirmingCancel(false);
                  }}
                  variant="primary"
                >
                  Confirm cancellation
                </Button>
                <Button
                  onClick={() => setConfirmingCancel(false)}
                  variant="outline"
                >
                  Keep order
                </Button>
              </div>
            </div>
          )}

          {order.status === "processing" && !confirmingCancel && (
            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                onClick={() => setConfirmingCancel(true)}
                variant="outline"
              >
                Cancel order
              </Button>
              <Button
                onClick={() => updateOrderStatus(order.id, "delivered")}
                variant="outline"
              >
                Mark as delivered
              </Button>
            </div>
          )}
          <p className="mt-3 text-xs text-muted">
            Updating the status here does not notify a delivery carrier.
          </p>
        </section>

        <section
          aria-labelledby="tracking-items-heading"
          className="mt-6 rounded-lg border border-border bg-white p-5 sm:p-7"
        >
          <h2
            className="text-lg font-semibold text-foreground"
            id="tracking-items-heading"
          >
            Items in this order
          </h2>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {order.items.map((item) => (
              <li
                className="flex flex-wrap items-start justify-between gap-4 py-4"
                key={item.key}
              >
                <div>
                  <Link
                    className="text-sm font-medium text-foreground hover:text-brand-copper"
                    href={`/products/${item.slug}`}
                    prefetch={false}
                  >
                    {item.name}
                  </Link>
                  {Object.entries(item.variants).length > 0 && (
                    <p className="mt-1 text-xs text-muted">
                      {Object.entries(item.variants)
                        .map(([name, value]) => `${name}: ${value}`)
                        .join(" · ")}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-muted">
                    Quantity: {item.quantity}
                  </p>
                </div>
                <p className="text-sm font-medium text-foreground">
                  {formatNaira(item.unitPrice * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid gap-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-medium text-foreground">
                {formatNaira(order.subtotal)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Delivery fee</dt>
              <dd className="font-medium text-foreground">
                {formatNaira(order.deliveryFee)}
              </dd>
            </div>
            <div className="mt-2 flex justify-between gap-4 border-t border-border pt-4 text-base">
              <dt className="font-semibold text-foreground">Total</dt>
              <dd className="font-semibold text-foreground">
                {formatNaira(order.total)}
              </dd>
            </div>
          </dl>
        </section>

        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/account/orders" variant="secondary">
            Order history
          </ButtonLink>
          <ButtonLink href="/account/cancellations" variant="outline">
            My cancellations
          </ButtonLink>
        </div>
      </Container>
    </main>
  );
}
