"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useStorefrontState } from "@/context/StorefrontState";
import { formatNaira } from "@/lib/currency";
import type { MockOrder, OrderStatus } from "@/types/order";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";

type OrderCardProps = {
  order: MockOrder;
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

export function OrderCard({ order }: OrderCardProps) {
  const { updateOrderStatus } = useStorefrontState();
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const firstItem = order.items[0];
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  function cancelOrder() {
    if (!updateOrderStatus(order.id, "cancelled")) {
      return;
    }

    setConfirmingCancel(false);
  }

  return (
    <li className="rounded-lg border border-border bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="text-sm font-semibold text-foreground">
            Order {order.orderNumber}
          </p>
          <p className="mt-1 text-xs text-muted">
            {new Date(order.createdAt).toLocaleDateString("en-NG", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>
        <Badge tone={statusTones[order.status]}>{statusLabels[order.status]}</Badge>
      </div>

      <div className="flex flex-wrap items-center gap-4 py-4">
        {firstItem && (
          <Link
            aria-label={`View ${firstItem.name}`}
            className="relative size-20 shrink-0 overflow-hidden rounded-md bg-surface"
            href={`/products/${firstItem.slug}`}
            prefetch={false}
          >
            <Image
              alt={firstItem.imageAlt}
              className="object-contain p-2"
              fill
              sizes="80px"
              src={firstItem.image}
            />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-medium text-foreground">
            {firstItem?.name ?? "Order items"}
            {order.items.length > 1 ? ` + ${order.items.length - 1} more` : ""}
          </p>
          <p className="mt-1 text-sm text-muted">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </p>
        </div>
        <p className="text-sm font-semibold text-brand-copper">
          {formatNaira(order.total)}
        </p>
      </div>

      {confirmingCancel && (
        <div
          className="mb-4 rounded-md border border-danger/30 bg-danger/5 p-4"
          role="group"
          aria-label={`Cancel order ${order.orderNumber}`}
        >
          <p className="text-sm font-medium text-foreground">
            Cancel this prototype order?
          </p>
          <p className="mt-1 text-xs text-muted">
            Delivered and already-cancelled orders cannot be cancelled.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={cancelOrder} variant="primary">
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

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <ButtonLink
          href={`/account/orders/${order.id}`}
          variant="outline"
        >
          Track order
        </ButtonLink>
        {order.status === "processing" && !confirmingCancel && (
          <Button
            onClick={() => setConfirmingCancel(true)}
            variant="outline"
          >
            Cancel order
          </Button>
        )}
      </div>
    </li>
  );
}
