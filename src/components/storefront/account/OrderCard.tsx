"use client";

import { customerOrderStatusLabel } from "@/lib/status-labels";
import { useState } from "react";
import { formatNaira } from "@/lib/currency";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { cancelCustomerOrder, type CustomerOrder } from "@/services/storefrontApi";
import { OrderItemPhotos } from "@/components/shared/OrderItemPhoto";

type OrderCardProps = {
  order: CustomerOrder;
  onOrderUpdated?: () => void;
};


export function OrderCard({ order, onOrderUpdated }: OrderCardProps) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [actionError, setActionError] = useState("");
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const isPending = order.status === "pending";

  async function cancelOrder() {
    setIsCancelling(true);
    setActionError("");
    try {
      await cancelCustomerOrder(order.id);
      setConfirmingCancel(false);
      onOrderUpdated?.();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "We could not cancel this order.",
      );
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <li className="rounded-lg border border-border bg-white p-4 shadow-sm sm:p-5">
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
            <Badge tone="warning">Paid, being confirmed</Badge>
          ) : (
            <Badge tone="danger">{order.paymentStatus.replaceAll("_", " ")}</Badge>
          )}
          <Badge
            tone={
              order.status === "delivered"
                ? "success"
                : order.status === "cancelled" || order.status === "rejected"
                  ? "danger"
                  : "warning"
            }
          >
            {customerOrderStatusLabel(order.status)}
          </Badge>
        </div>
      </div>

      <div className="py-4">
        <div className="flex items-center gap-3">
          <OrderItemPhotos items={order.items} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {order.items[0]?.productNameSnapshot ?? "Order items"}
            </p>
            {order.items.length > 1 && (
              <p className="mt-0.5 text-xs text-muted">
                and {order.items.length - 1} more product{order.items.length === 2 ? "" : "s"}
              </p>
            )}
          </div>
        </div>
        <p className="mt-1 text-xs text-muted">
          {itemCount} {itemCount === 1 ? "item" : "items"} · Total:{" "}
          <span className="font-semibold text-foreground">
            {formatNaira(order.totalKobo / 100)}
          </span>
        </p>
        <p className="mt-1 text-xs text-muted">
          Payment:{" "}
          {order.paymentMethod === "paystack"
            ? "Paystack"
            : order.paymentMethod === "cash_on_delivery"
              ? "Cash on delivery"
              : "Bank transfer"}
        </p>
      </div>

      {confirmingCancel && (
        <div
          aria-label={`Cancel order ${order.orderNumber}`}
          className="mt-2 rounded-md border border-danger/30 bg-danger/5 p-4 text-xs"
          role="group"
        >
          <p className="font-semibold text-danger">Cancel this order?</p>
          <p className="mt-1 text-muted">
            This can't be undone. If you've paid, you'll get a full refund.
          </p>
          {actionError && (
            <p className="mt-2 text-danger" role="alert">{actionError}</p>
          )}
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
