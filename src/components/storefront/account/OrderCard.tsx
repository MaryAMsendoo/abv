"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useStorefrontState } from "@/context/StorefrontState";
import { formatNaira } from "@/lib/currency";
import type { MockOrder, OrderStatus } from "@/types/order";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { cancelCustomerOrder } from "@/services/storefrontApi";

type OrderCardProps = {
  order: MockOrder;
  onOrderUpdated?: () => void;
};

const statusLabels: Record<OrderStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  processing: "Processing",
  on_transit: "On Transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

const statusTones: Record<OrderStatus, "warning" | "success" | "danger"> = {
  pending: "warning",
  accepted: "warning",
  processing: "warning",
  on_transit: "warning",
  delivered: "success",
  cancelled: "danger",
  rejected: "danger",
};

export function OrderCard({ order, onOrderUpdated }: OrderCardProps) {
  const { updateOrderStatus } = useStorefrontState();
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const firstItem = order.items[0];
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  async function cancelOrder() {
    setIsCancelling(true);
    try {
      await cancelCustomerOrder(order.id);
    } catch {
      updateOrderStatus(order.id, "cancelled");
    } finally {
      setIsCancelling(false);
      setConfirmingCancel(false);
      onOrderUpdated?.();
    }
  }

  const isPending = order.status === "pending" || order.status === "processing";

  return (
    <li className="rounded-lg border border-border bg-white p-4 sm:p-5 shadow-sm">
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
        <div className="flex items-center gap-2">
          {order.paymentStatus === "paid" ? (
            <Badge tone="success">Paid</Badge>
          ) : order.paymentStatus === "pending_verification" ? (
            <Badge tone="warning">Pending Verification</Badge>
          ) : null}
          <Badge tone={statusTones[order.status] ?? "warning"}>
            {statusLabels[order.status] ?? order.status}
          </Badge>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 py-4">
        {firstItem && (
          <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-surface border border-border">
            <Image
              alt={firstItem.imageAlt || firstItem.name}
              className="object-contain p-1"
              fill
              sizes="64px"
              src={firstItem.image || "/brand/logo.svg"}
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            {firstItem ? firstItem.name : "Fashion item"}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {itemCount} {itemCount === 1 ? "item" : "items"} · Total:{" "}
            <span className="font-semibold text-foreground">
              {formatNaira(order.total)}
            </span>
          </p>
          {order.paymentMethod === "bank_transfer" && (
            <p className="mt-1 text-xs text-muted">
              Payment: Direct Bank Transfer {order.paymentReceiptUrl ? "(Receipt uploaded)" : ""}
            </p>
          )}
          {order.paymentMethod === "paystack" && (
            <p className="mt-1 text-xs text-muted">Payment: Paystack (Online)</p>
          )}
        </div>
      </div>

      {confirmingCancel && (
        <div
          aria-label={`Cancel order ${order.orderNumber}`}
          className="mt-2 rounded-md border border-danger/30 bg-danger/5 p-4 text-xs"
          role="group"
        >
          <p className="font-semibold text-danger">Cancel this order?</p>
          <p className="mt-1 text-muted">
            This action cannot be undone. Once cancelled, reserved items are released.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              className="!min-h-9 !px-3 !text-xs"
              disabled={isCancelling}
              onClick={cancelOrder}
              variant="primary"
            >
              {isCancelling ? "Cancelling..." : "Confirm cancellation"}
            </Button>
            <Button
              className="!min-h-9 !px-3 !text-xs"
              disabled={isCancelling}
              onClick={() => setConfirmingCancel(false)}
              variant="outline"
            >
              Keep order
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
        {isPending && !confirmingCancel && (
          <Button
            className="!min-h-9 !px-3 !text-xs"
            onClick={() => setConfirmingCancel(true)}
            variant="outline"
          >
            Cancel
          </Button>
        )}
        <ButtonLink
          className="!min-h-9 !px-3 !text-xs"
          href={`/account/orders/${order.id}`}
          variant="secondary"
        >
          View details
        </ButtonLink>
      </div>
    </li>
  );
}
