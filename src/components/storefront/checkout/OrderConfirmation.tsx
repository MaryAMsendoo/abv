"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useStorefrontState } from "@/context/StorefrontState";
import { formatNaira } from "@/lib/currency";
import { fetchCustomerOrder, type CustomerOrder } from "@/services/storefrontApi";

type OrderConfirmationProps = {
  orderId: string;
};

export function OrderConfirmation({ orderId }: OrderConfirmationProps) {
  const { findOrder, isHydrated } = useStorefrontState();
  const [liveOrder, setLiveOrder] = useState<CustomerOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Attempt to fetch from backend first
  useEffect(() => {
    let active = true;

    async function loadOrder() {
      try {
        const order = await fetchCustomerOrder(orderId);
        if (active) {
          setLiveOrder(order);
        }
      } catch {
        // Fallback to local mock if not found on backend
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadOrder();

    return () => {
      active = false;
    };
  }, [orderId]);

  if (isLoading && !isHydrated) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <p aria-busy="true" className="text-sm text-muted">
            Loading your order confirmation…
          </p>
        </Container>
      </main>
    );
  }

  // Use live backend order if available, or fallback to mock order from local storage
  const mockOrder = findOrder(orderId);

  if (!liveOrder && !mockOrder) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <div className="mb-8">
            <PageHeading eyebrow="Order confirmation" title="Order not found" />
          </div>
          <EmptyState
            action={
              <ButtonLink href="/shop" variant="secondary">
                Continue shopping
              </ButtonLink>
            }
            description="We could not find this order. Please verify the order number in your order history."
            title="No order found"
          />
        </Container>
      </main>
    );
  }

  // Normalization between live backend order and fallback mock order
  const orderNumber = liveOrder?.orderNumber ?? mockOrder?.orderNumber ?? orderId;
  const customerName = liveOrder?.recipientNameSnapshot ?? mockOrder?.customer?.fullName ?? "Valued Customer";
  const customerEmail = liveOrder?.recipientEmailSnapshot ?? mockOrder?.customer?.email ?? "";
  const customerPhone = liveOrder?.recipientPhoneSnapshot ?? mockOrder?.customer?.phone ?? "";
  const deliveryAddress = liveOrder
    ? `${liveOrder.streetSnapshot}${liveOrder.apartmentSnapshot ? `, ${liveOrder.apartmentSnapshot}` : ""}, ${liveOrder.citySnapshot}, ${liveOrder.stateSnapshot}`
    : `${mockOrder?.customer?.streetAddress ?? ""}${mockOrder?.customer?.apartment ? `, ${mockOrder?.customer?.apartment}` : ""}, ${mockOrder?.customer?.city ?? ""}`;

  const paymentMethod = liveOrder?.paymentMethod ?? (mockOrder?.paymentMethod === "card" ? "paystack" : "bank_transfer");
  const paymentStatus = liveOrder?.paymentStatus ?? (mockOrder?.paymentStatus ?? "unpaid");
  const subtotal = liveOrder ? liveOrder.subtotalKobo / 100 : (mockOrder?.subtotal ?? 0);
  const deliveryFee = liveOrder ? liveOrder.deliveryFeeKobo / 100 : (mockOrder?.deliveryFee ?? 0);
  const total = liveOrder ? liveOrder.totalKobo / 100 : (mockOrder?.total ?? 0);
  const receiptUrl = liveOrder?.paymentReceiptUrl ?? null;

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <div className="mx-auto max-w-3xl">
          {/* Header Banner */}
          <div className="rounded-xl border border-brand-copper/30 bg-gradient-to-br from-brand-copper/10 via-surface to-surface p-6 sm:p-8 shadow-sm">
            <span className="inline-block rounded-full bg-brand-copper/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-copper">
              {paymentStatus === "paid" ? "Payment Confirmed" : "Order Placed"}
            </span>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Thank you, {customerName}!
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-muted">
              {paymentMethod === "bank_transfer"
                ? "Your order and transfer receipt have been received. Our team will verify your payment and prepare your items for delivery."
                : paymentMethod === "cash_on_delivery"
                  ? paymentStatus === "paid"
                    ? "Your cash payment has been recorded. We are preparing your order for delivery."
                    : "Your order is confirmed. Please pay the delivery agent in cash when your order arrives."
                  : paymentStatus === "paid"
                    ? "Your Paystack online payment was received and verified. We are preparing your order for shipping."
                    : "Your order has been placed. We look forward to delivering to you soon."}
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-brand-copper/20 pt-5 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-muted">Order number</dt>
                <dd className="mt-1 font-mono font-bold text-foreground">{orderNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Order status</dt>
                <dd className="mt-1 font-semibold text-foreground capitalize">
                  {liveOrder?.status ?? "Processing"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Payment method</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {paymentMethod === "paystack" ? "Paystack (Online)" : "Bank Transfer"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Payment status</dt>
                <dd className="mt-1 font-semibold">
                  {paymentStatus === "paid" ? (
                    <span className="text-success font-bold">Paid</span>
                  ) : paymentStatus === "pending_verification" ? (
                    <span className="text-warning font-bold">Pending Verification</span>
                  ) : (
                    <span className="text-muted font-bold">Unpaid</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {/* Uploaded Receipt Preview if Bank Transfer */}
          {receiptUrl && (
            <div className="mt-6 rounded-lg border border-border bg-white p-5 shadow-sm">
              <h2 className="text-base font-semibold text-foreground">
                Uploaded Payment Receipt
              </h2>
              <p className="mt-1 text-xs text-muted">
                Your receipt screenshot has been saved with your order for administrative verification.
              </p>
              <div className="mt-3 relative h-48 w-full max-w-sm overflow-hidden rounded-md border border-border bg-surface">
                <Image
                  alt="Payment receipt screenshot"
                  className="object-contain p-2"
                  fill
                  src={receiptUrl}
                />
              </div>
            </div>
          )}

          {/* Delivery & Items Summary */}
          <section
            aria-labelledby="confirmation-summary-heading"
            className="mt-6 rounded-lg border border-border bg-white p-5 sm:p-7 shadow-sm"
          >
            <h2
              className="text-lg font-semibold text-foreground"
              id="confirmation-summary-heading"
            >
              Order & Delivery Summary
            </h2>

            <div className="mt-3 rounded-md bg-surface-subtle p-4 text-sm">
              <p className="font-semibold text-foreground">{customerName}</p>
              <p className="text-muted mt-0.5">{deliveryAddress}</p>
              {(customerPhone || customerEmail) && (
                <p className="text-xs text-muted mt-1">
                  {customerPhone} {customerEmail ? `· ${customerEmail}` : ""}
                </p>
              )}
            </div>

            {/* Items List */}
            <div className="mt-6 divide-y divide-border border-y border-border">
              {liveOrder?.items ? (
                liveOrder.items.map((item) => (
                  <div className="flex items-center justify-between py-3.5 text-sm" key={item.id}>
                    <div>
                      <p className="font-medium text-foreground">{item.productNameSnapshot}</p>
                      <p className="text-xs text-muted">
                        Qty: {item.quantity} · SKU: {item.skuSnapshot}
                      </p>
                    </div>
                    <p className="font-semibold text-foreground">
                      {formatNaira(item.lineTotalKobo / 100)}
                    </p>
                  </div>
                ))
              ) : (
                mockOrder?.items.map((item) => (
                  <div className="flex items-center justify-between py-3.5 text-sm" key={item.key}>
                    <div>
                      <p className="font-medium text-foreground">{item.name}</p>
                      <p className="text-xs text-muted">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-semibold text-foreground">
                      {formatNaira(item.unitPrice * item.quantity)}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Totals */}
            <dl className="mt-5 grid gap-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium text-foreground">{formatNaira(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery fee</dt>
                <dd className="font-medium text-foreground">{formatNaira(deliveryFee)}</dd>
              </div>
              <div className="mt-2 flex justify-between border-t border-border pt-3 text-base">
                <dt className="font-bold text-foreground">Total Paid / Due</dt>
                <dd className="font-bold text-brand-copper text-lg">{formatNaira(total)}</dd>
              </div>
            </dl>
          </section>

          {/* Next Steps Buttons */}
          <div className="mt-8 flex flex-wrap gap-4">
            <ButtonLink href="/account/orders" variant="primary">
              View Order History
            </ButtonLink>
            <ButtonLink href={`/account/orders/${orderId}`} variant="outline">
              Track Order
            </ButtonLink>
            <ButtonLink href="/shop" variant="secondary">
              Continue Shopping
            </ButtonLink>
          </div>
        </div>
      </Container>
    </main>
  );
}
