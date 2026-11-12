"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { BankTransferPanel } from "@/components/storefront/checkout/BankTransferPanel";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { formatNaira } from "@/lib/currency";
import {
  fetchCustomerOrder,
  initializePaystackPayment,
  type CustomerOrder,
} from "@/services/storefrontApi";
import { OrderItemPhoto } from "@/components/shared/OrderItemPhoto";

type OrderConfirmationProps = {
  orderId: string;
};

export function OrderConfirmation({ orderId }: OrderConfirmationProps) {
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [isRetryingPayment, setIsRetryingPayment] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadOrder() {
      setIsLoading(true);
      setLoadError("");
      try {
        const result = await fetchCustomerOrder(orderId);
        if (active) setOrder(result);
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

  async function retryPaystackPayment() {
    setIsRetryingPayment(true);
    setPaymentError("");
    try {
      const callbackUrl = `${window.location.origin}/checkout/verify?orderId=${encodeURIComponent(orderId)}`;
      const payment = await initializePaystackPayment(orderId, callbackUrl);
      window.location.assign(payment.authorizationUrl);
    } catch (error) {
      setPaymentError(
        error instanceof Error
          ? error.message
          : "Payment didn't start. Please try again.",
      );
      setIsRetryingPayment(false);
    }
  }

  if (isLoading) {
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

  if (!order) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <div className="mb-8">
            <PageHeading eyebrow="Order confirmation" title="Order unavailable" />
          </div>
          <div className="mx-auto max-w-2xl">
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
              title="Live order details could not be loaded"
            />
            <p className="mt-4 text-center text-sm text-muted">
              You can also check your <Link className="underline" href="/account/orders">order history</Link>.
            </p>
          </div>
        </Container>
      </main>
    );
  }

  const deliveryAddress = [
    order.streetSnapshot,
    order.apartmentSnapshot,
    order.citySnapshot,
    order.stateSnapshot,
  ]
    .filter(Boolean)
    .join(", ");
  const canRetryPaystack =
    order.paymentMethod === "paystack" &&
    order.paymentStatus !== "paid" &&
    order.status !== "cancelled" &&
    order.status !== "rejected";

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <div className="mx-auto max-w-3xl">
          <div className="rounded-xl border border-brand-copper/30 bg-gradient-to-br from-brand-copper/10 via-surface to-surface p-6 shadow-sm sm:p-8">
            <span className="inline-block rounded-full bg-brand-copper/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-copper">
              {order.paymentStatus === "paid" ? "Payment Confirmed" : "Order Placed"}
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Thank you, {order.recipientNameSnapshot}!
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {order.paymentMethod === "cash_on_delivery"
                ? order.paymentStatus === "paid"
                  ? "Payment received. We're getting your order ready."
                  : "Your order is placed. Please pay the delivery agent in cash when your order arrives."
                : order.paymentStatus === "paid"
                  ? "Payment received. We're getting your order ready."
                  : "Your order is saved. Pay now to confirm it."}
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-brand-copper/20 pt-5 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-muted">Order number</dt>
                <dd className="mt-1 font-mono font-bold text-foreground">{order.orderNumber}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Order status</dt>
                <dd className="mt-1 font-semibold capitalize text-foreground">{order.status.replaceAll("_", " ")}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Payment method</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {order.paymentMethod === "paystack"
                    ? "Paystack"
                    : order.paymentMethod === "cash_on_delivery"
                      ? "Cash on delivery"
                      : "Bank transfer"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Payment status</dt>
                <dd className="mt-1 font-bold capitalize text-foreground">
                  {order.paymentStatus.replaceAll("_", " ")}
                </dd>
              </div>
            </dl>
          </div>

          {order.paymentMethod === "bank_transfer" && (
            <BankTransferPanel onChanged={() => setReloadKey((key) => key + 1)} orderId={order.id} />
          )}

          {canRetryPaystack && (
            <div className="mt-6 rounded-lg border border-warning/30 bg-warning/5 p-5">
              <h2 className="font-semibold text-foreground">Payment is not confirmed yet</h2>
              <p className="mt-1 text-sm text-muted">
                {order.paymentExpiresAt
                  ? `Please pay by ${new Date(order.paymentExpiresAt).toLocaleString("en-NG", { timeStyle: "short", dateStyle: "medium" })}. After that the order is cancelled and the items go back on sale.`
                  : "You can safely try again; the amount won't change."}{" "}
                If you already paid, wait a minute and refresh this page before paying again.
              </p>
              {paymentError && (
                <p className="mt-3 text-sm text-danger" role="alert">{paymentError}</p>
              )}
              <Button
                className="mt-4"
                disabled={isRetryingPayment}
                onClick={retryPaystackPayment}
              >
                {isRetryingPayment ? "Opening Paystack…" : `Retry payment (${formatNaira(order.totalKobo / 100)})`}
              </Button>
            </div>
          )}

          <section
            aria-labelledby="confirmation-summary-heading"
            className="mt-6 rounded-lg border border-border bg-white p-5 shadow-sm sm:p-7"
          >
            <h2 className="text-lg font-semibold text-foreground" id="confirmation-summary-heading">
              Order & Delivery Summary
            </h2>
            <div className="mt-3 rounded-md bg-surface-subtle p-4 text-sm">
              <p className="font-semibold text-foreground">{order.recipientNameSnapshot}</p>
              <p className="mt-0.5 text-muted">{deliveryAddress}</p>
              <p className="mt-1 text-xs text-muted">
                {order.recipientPhoneSnapshot}
                {order.recipientEmailSnapshot ? ` · ${order.recipientEmailSnapshot}` : ""}
              </p>
            </div>

            <div className="mt-6 divide-y divide-border border-y border-border">
              {(order.items ?? []).map((item) => (
                <div className="flex items-center justify-between gap-4 py-3.5 text-sm" key={item.id}>
                  <div className="flex items-center gap-3">
                  <OrderItemPhoto item={item} />
                  <div>
                    <p className="font-medium text-foreground">{item.productNameSnapshot}</p>
                    <p className="text-xs text-muted">
                      Qty: {item.quantity}
                      {item.skuSnapshot ? ` · SKU: ${item.skuSnapshot}` : ""}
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
                  <p className="shrink-0 font-semibold text-foreground">
                    {formatNaira(item.lineTotalKobo / 100)}
                  </p>
                </div>
              ))}
            </div>

            <dl className="mt-5 grid gap-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-medium text-foreground">{formatNaira(order.subtotalKobo / 100)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Delivery fee</dt>
                <dd className="font-medium text-foreground">{formatNaira(order.deliveryFeeKobo / 100)}</dd>
              </div>
              {order.discountKobo > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted">
                    Coupon{order.couponCode ? <> <span className="font-mono">{order.couponCode}</span></> : null}
                  </dt>
                  <dd className="font-medium text-success">-{formatNaira(order.discountKobo / 100)}</dd>
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-border pt-3 text-base">
                <dt className="font-bold text-foreground">Total due</dt>
                <dd className="text-lg font-bold text-brand-copper">{formatNaira(order.totalKobo / 100)}</dd>
              </div>
            </dl>
          </section>

          <div className="mt-8 flex flex-wrap gap-4">
            <ButtonLink href="/account/orders" variant="primary">View Order History</ButtonLink>
            <ButtonLink href={`/account/orders/${order.id}`} variant="outline">Track Order</ButtonLink>
            <ButtonLink href="/shop" variant="secondary">Continue Shopping</ButtonLink>
          </div>
        </div>
      </Container>
    </main>
  );
}
