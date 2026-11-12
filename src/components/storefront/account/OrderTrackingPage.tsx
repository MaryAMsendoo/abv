"use client";

import { customerOrderStatusLabel } from "@/lib/status-labels";
import Image from "next/image";
import { BankTransferPanel } from "@/components/storefront/checkout/BankTransferPanel";
import { OrderProblemPanel } from "@/components/storefront/account/OrderProblemPanel";
import { usePublicSettings } from "@/lib/public-settings";
import { useEffect, useState } from "react";
import { formatNaira } from "@/lib/currency";
import type { OrderStatus } from "@/types/order";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { cancelCustomerOrder, fetchCustomerOrder, type CustomerOrder } from "@/services/storefrontApi";
import { OrderItemPhoto } from "@/components/shared/OrderItemPhoto";

type OrderTrackingPageProps = {
  orderId: string;
};


const statusTones: Record<OrderStatus, "warning" | "success" | "danger"> = {
  pending: "warning",
  accepted: "warning",
  on_transit: "warning",
  delivered: "success",
  cancelled: "danger",
  rejected: "danger",
};

export function OrderTrackingPage({ orderId }: OrderTrackingPageProps) {
  const [liveOrder, setLiveOrder] = useState<CustomerOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const settings = usePublicSettings();
  const [isCancelling, setIsCancelling] = useState(false);
  const [actionError, setActionError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadOrder() {
      setIsLoading(true);
      setLoadError("");
      try {
        const data = await fetchCustomerOrder(orderId);
        if (active) setLiveOrder(data);
      } catch (error) {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "We could not load this order from your account.",
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadOrder();

    return () => {
      active = false;
    };
  }, [orderId, reloadKey]);

  if (isLoading) {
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

  if (!liveOrder) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <PageHeading eyebrow="My account" title="Order not found" />
          <div className="mt-8">
            <EmptyState
              action={
                <Button
                  onClick={() => setReloadKey((key) => key + 1)}
                  variant="secondary"
                >
                  Try again
                </Button>
              }
              description={loadError || "We could not load this order from your account."}
              title="Order details unavailable"
            />
          </div>
        </Container>
      </main>
    );
  }

  const orderNumber = liveOrder.orderNumber;
  const status: OrderStatus = liveOrder.status;
  const paymentStatus = liveOrder.paymentStatus;
  const createdAt = liveOrder.createdAt;
  const subtotal = liveOrder.subtotalKobo / 100;
  const deliveryFee = liveOrder.deliveryFeeKobo / 100;
  const total = liveOrder.totalKobo / 100;
  const receiptUrl = liveOrder.paymentReceiptUrl;
  const recipientName = liveOrder.recipientNameSnapshot;
  const recipientAddress = `${liveOrder.streetSnapshot}${liveOrder.apartmentSnapshot ? `, ${liveOrder.apartmentSnapshot}` : ""}, ${liveOrder.citySnapshot}, ${liveOrder.stateSnapshot}`;

  const isPending = status === "pending";
  // Customers may cancel until ABV accepts; paid orders are refunded in full.
  // A transfer still being checked is handled by the store instead.
  const canCancel =
    isPending && settings.customer_cancellation_enabled && paymentStatus !== "pending_verification";
  const paidOnline = paymentStatus === "paid";

  async function handleCancel() {
    setIsCancelling(true);
    setActionError("");
    try {
      const updated = await cancelCustomerOrder(orderId);
      setLiveOrder(updated);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "We could not cancel this order.",
      );
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description={`Order #${orderNumber}`}
          eyebrow="My account"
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
                <Badge tone="warning">Payment: Paid, being confirmed</Badge>
              ) : (
                <Badge tone="danger">Payment: Unpaid</Badge>
              )}
              <Badge tone={statusTones[status] ?? "warning"}>
                {customerOrderStatusLabel(status)}
              </Badge>
            </div>
          </div>

          <p className="mt-3 text-sm leading-6 text-muted">
            {status === "pending" && "We've got your order. We start once your payment is confirmed."}
            {status === "accepted" && "We're getting your order ready to send."}
            {status === "on_transit" && "Your order is on its way to you."}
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
                {paidOnline
                  ? `You'll get a full refund of ${formatNaira(total)}, back the way you paid. Card refunds usually take 5 to 10 working days to reach you.`
                  : "Your order will be cancelled. You haven't been charged."}
              </p>
              {actionError && (
                <p className="mt-2 text-danger" role="alert">{actionError}</p>
              )}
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

          {canCancel && !confirmingCancel && (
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

        {status === "delivered" && <OrderProblemPanel orderId={liveOrder.id} />}

        {/* Direct bank transfer: details, deadline, receipts (private links) */}
        {liveOrder.paymentMethod === "bank_transfer" && <BankTransferPanel orderId={liveOrder.id} />}

        {/* Receipt link saved by the old flow (orders before Phase 1.7) */}
        {receiptUrl && liveOrder.paymentMethod !== "bank_transfer" && (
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
                unoptimized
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
            {(liveOrder.items ?? []).map((item) => (
              <div className="flex flex-wrap items-center justify-between gap-4 py-3.5" key={item.id}>
                <div className="flex items-center gap-3">
                <OrderItemPhoto item={item} />
                <div>
                  <p className="text-sm font-medium text-foreground">{item.productNameSnapshot}</p>
                  <p className="text-xs text-muted">
                    Quantity: {item.quantity} · SKU: {item.skuSnapshot}
                  </p>
                  {Object.entries(item.selectedOptionsSnapshot).length > 0 && (
                    <p className="text-xs text-muted">
                      {Object.entries(item.selectedOptionsSnapshot)
                        .map(([name, value]) => `${name}: ${value}`)
                        .join(" · ")}
                    </p>
                  )}
                </div>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {formatNaira(item.lineTotalKobo / 100)}
                </p>
              </div>
            ))}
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
            {liveOrder.discountKobo > 0 && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">
                  Coupon{liveOrder.couponCode ? <> <span className="font-mono">{liveOrder.couponCode}</span></> : null}
                </dt>
                <dd className="font-medium text-success">-{formatNaira(liveOrder.discountKobo / 100)}</dd>
              </div>
            )}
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
