"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useStorefrontState } from "@/context/StorefrontState";
import { formatNaira } from "@/lib/currency";
import type { MockOrder, OrderStatus } from "@/types/order";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { cancelCustomerOrder, fetchCustomerOrder, type CustomerOrder } from "@/services/storefrontApi";

type OrderTrackingPageProps = {
  orderId: string;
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

export function OrderTrackingPage({ orderId }: OrderTrackingPageProps) {
  const { findOrder, isHydrated, updateOrderStatus } = useStorefrontState();
  const [liveOrder, setLiveOrder] = useState<CustomerOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadOrder() {
      try {
        const data = await fetchCustomerOrder(orderId);
        if (active) setLiveOrder(data);
      } catch {
        // Fallback to local
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadOrder();

    return () => {
      active = false;
    };
  }, [orderId]);

  const mockOrder = isHydrated ? findOrder(orderId) : undefined;

  if (isLoading && !isHydrated) {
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

  if (!liveOrder && !mockOrder) {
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
              description="We could not find this order."
              title="Order not found"
            />
          </div>
        </Container>
      </main>
    );
  }

  const orderNumber = liveOrder?.orderNumber ?? mockOrder?.orderNumber ?? orderId;
  const status: OrderStatus = (liveOrder?.status ?? mockOrder?.status ?? "pending") as OrderStatus;
  const paymentStatus = liveOrder?.paymentStatus ?? (mockOrder?.paymentStatus ?? "unpaid");
  const paymentMethod = liveOrder?.paymentMethod ?? mockOrder?.paymentMethod;
  const createdAt = liveOrder?.createdAt ?? mockOrder?.createdAt ?? new Date().toISOString();
  const subtotal = liveOrder ? liveOrder.subtotalKobo / 100 : (mockOrder?.subtotal ?? 0);
  const deliveryFee = liveOrder ? liveOrder.deliveryFeeKobo / 100 : (mockOrder?.deliveryFee ?? 0);
  const total = liveOrder ? liveOrder.totalKobo / 100 : (mockOrder?.total ?? 0);
  const receiptUrl = liveOrder?.paymentReceiptUrl ?? null;
  const recipientName = liveOrder?.recipientNameSnapshot ?? mockOrder?.customer?.fullName;
  const recipientAddress = liveOrder
    ? `${liveOrder.streetSnapshot}${liveOrder.apartmentSnapshot ? `, ${liveOrder.apartmentSnapshot}` : ""}, ${liveOrder.citySnapshot}, ${liveOrder.stateSnapshot}`
    : mockOrder?.customer
      ? `${mockOrder.customer.streetAddress}, ${mockOrder.customer.city}`
      : undefined;

  const isPending = status === "pending" || status === "processing";

  async function handleCancel() {
    setIsCancelling(true);
    try {
      if (liveOrder) {
        const updated = await cancelCustomerOrder(orderId);
        setLiveOrder(updated);
      } else {
        updateOrderStatus(orderId, "cancelled");
      }
    } catch (err) {
      console.error("Cancel order error", err);
    } finally {
      setIsCancelling(false);
      setConfirmingCancel(false);
    }
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description={`Order #${orderNumber}`}
          eyebrow="Customer account"
          title="Track order"
        />

        {/* Current Status Box */}
        <section
          aria-labelledby="tracking-status-heading"
          className="mt-7 rounded-lg border border-border bg-white p-5 sm:p-7 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              className="text-lg font-semibold text-foreground"
              id="tracking-status-heading"
            >
              Order Status
            </h2>
            <div className="flex items-center gap-2">
              {paymentStatus === "paid" ? (
                <Badge tone="success">Payment: Paid</Badge>
              ) : paymentStatus === "pending_verification" ? (
                <Badge tone="warning">Payment: Pending Verification</Badge>
              ) : (
                <Badge tone="danger">Payment: Unpaid</Badge>
              )}
              <Badge tone={statusTones[status] ?? "warning"}>
                {statusLabels[status] ?? status}
              </Badge>
            </div>
          </div>

          <p className="mt-3 text-sm leading-6 text-muted">
            {status === "pending" && "Your order is pending review and inventory reservation."}
            {status === "accepted" && "Your order has been confirmed and is being packaged for dispatch."}
            {status === "on_transit" && "Your package is on transit with our delivery courier."}
            {status === "delivered" && "This order has been delivered."}
            {status === "cancelled" && "This order was cancelled."}
            {status === "rejected" && "This order was rejected by administration."}
          </p>

          <p className="mt-2 text-xs text-muted">
            Placed on{" "}
            {new Date(createdAt).toLocaleString("en-NG", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>

          {/* Cancellation section */}
          {confirmingCancel && (
            <div
              aria-label={`Cancel order ${orderNumber}`}
              className="mt-5 rounded-md border border-danger/30 bg-danger/5 p-4 text-xs"
              role="group"
            >
              <p className="font-semibold text-danger">Cancel this order?</p>
              <p className="mt-1 text-muted">
                Only pending orders can be cancelled. Once cancelled, reserved stock is released.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  className="!min-h-9 !px-3 !text-xs"
                  disabled={isCancelling}
                  onClick={handleCancel}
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

          {isPending && !confirmingCancel && (
            <div className="mt-5 flex flex-wrap gap-3">
              <Button
                className="!min-h-9 !px-3 !text-xs"
                onClick={() => setConfirmingCancel(true)}
                variant="outline"
              >
                Cancel order
              </Button>
            </div>
          )}
        </section>

        {/* Uploaded Receipt Details if Bank Transfer */}
        {receiptUrl && (
          <section className="mt-6 rounded-lg border border-border bg-white p-5 sm:p-7 shadow-sm">
            <h2 className="text-lg font-semibold text-foreground">Payment Receipt</h2>
            <p className="mt-1 text-xs text-muted">
              Submitted proof of payment for this order.
            </p>
            <div className="mt-3 relative h-48 w-full max-w-sm overflow-hidden rounded-md border border-border bg-surface">
              <Image
                alt="Bank transfer screenshot"
                className="object-contain p-2"
                fill
                src={receiptUrl}
              />
            </div>
            {liveOrder?.bankTransferNote && (
              <p className="mt-2 text-xs text-muted">
                <strong>Transfer note:</strong> {liveOrder.bankTransferNote}
              </p>
            )}
          </section>
        )}

        {/* Delivery Address */}
        {recipientAddress && (
          <section className="mt-6 rounded-lg border border-border bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-foreground">Delivery Destination</h2>
            <p className="mt-1 text-sm text-foreground font-medium">{recipientName}</p>
            <p className="text-xs text-muted mt-0.5">{recipientAddress}</p>
          </section>
        )}

        {/* Order Items */}
        <section
          aria-labelledby="tracking-items-heading"
          className="mt-6 rounded-lg border border-border bg-white p-5 sm:p-7 shadow-sm"
        >
          <h2
            className="text-lg font-semibold text-foreground"
            id="tracking-items-heading"
          >
            Items in this order
          </h2>
          <div className="mt-4 divide-y divide-border border-y border-border">
            {liveOrder?.items ? (
              liveOrder.items.map((item) => (
                <div className="flex flex-wrap items-center justify-between gap-4 py-3.5" key={item.id}>
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.productNameSnapshot}</p>
                    <p className="text-xs text-muted">
                      Quantity: {item.quantity} · SKU: {item.skuSnapshot}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {formatNaira(item.lineTotalKobo / 100)}
                  </p>
                </div>
              ))
            ) : (
              mockOrder?.items.map((item) => (
                <div className="flex flex-wrap items-center justify-between gap-4 py-3.5" key={item.key}>
                  <div>
                    <p className="text-sm font-medium text-foreground">{item.name}</p>
                    <p className="text-xs text-muted">Quantity: {item.quantity}</p>
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {formatNaira(item.unitPrice * item.quantity)}
                  </p>
                </div>
              ))
            )}
          </div>

          <dl className="mt-5 grid gap-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-medium text-foreground">{formatNaira(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Delivery fee</dt>
              <dd className="font-medium text-foreground">{formatNaira(deliveryFee)}</dd>
            </div>
            <div className="mt-2 flex justify-between gap-4 border-t border-border pt-3 text-base">
              <dt className="font-bold text-foreground">Total</dt>
              <dd className="font-bold text-brand-copper text-lg">{formatNaira(total)}</dd>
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
