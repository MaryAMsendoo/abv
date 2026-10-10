"use client";

import Link from "next/link";
import { useStorefrontState } from "@/context/StorefrontState";
import { formatNaira } from "@/lib/currency";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";

type OrderConfirmationProps = {
  orderId: string;
};

export function OrderConfirmation({ orderId }: OrderConfirmationProps) {
  const { findOrder, isHydrated } = useStorefrontState();
  const order = isHydrated ? findOrder(orderId) : undefined;

  if (!isHydrated) {
    return (
      <main className="flex-1 py-8 sm:py-12" id="main-content">
        <Container>
          <p aria-busy="true" className="text-sm text-muted">
            Loading your demo order…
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
            <PageHeading
              eyebrow="Order confirmation"
              title="Order not found"
            />
          </div>
          <EmptyState
            action={
              <ButtonLink href="/shop" variant="secondary">
                Continue shopping
              </ButtonLink>
            }
            description="This demo order is not saved in this browser. Complete checkout to create a prototype order."
            title="No saved order"
          />
        </Container>
      </main>
    );
  }

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <div className="mx-auto max-w-3xl">
          <div className="rounded-lg border border-brand-copper/25 bg-brand-copper/5 p-5 sm:p-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-copper">
              Prototype order recorded
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {order.customer
                ? `Thank you, ${order.customer.fullName}`
                : "Your demo order is ready"}
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted">
              This is a simulated confirmation for this browser prototype. No
              payment was processed and no delivery has been arranged.
            </p>
            <dl className="mt-5 grid gap-3 border-t border-brand-copper/20 pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Demo order number</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {order.orderNumber}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Simulated status</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  Processing
                </dd>
              </div>
              <div>
                <dt className="text-muted">Payment selection</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  {order.paymentMethod === "card"
                    ? "Card (demo only)"
                    : "Cash on delivery (demo only)"}
                </dd>
              </div>
              <div>
                <dt className="text-muted">Payment status</dt>
                <dd className="mt-1 font-semibold text-foreground">
                  Not processed
                </dd>
              </div>
            </dl>
          </div>

          <section
            aria-labelledby="confirmation-summary-heading"
            className="mt-8 rounded-lg border border-border bg-white p-5 sm:p-7"
          >
            <h2
              className="text-lg font-semibold text-foreground"
              id="confirmation-summary-heading"
            >
              Order summary
            </h2>
            {order.customer && (
              <>
                <p className="mt-3 text-sm leading-6 text-muted">
                  Delivery to {order.customer.fullName},{" "}
                  {order.customer.streetAddress}
                  {order.customer.apartment
                    ? `, ${order.customer.apartment}`
                    : ""}
                  , {order.customer.city}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {order.customer.email} · {order.customer.phone}
                </p>
              </>
            )}
            <ul className="mt-5 divide-y divide-border border-y border-border">
              {order.items.map((item) => (
                <li
                  className="flex items-start justify-between gap-4 py-4"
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
                  <p className="shrink-0 text-sm font-medium text-foreground">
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
                <dt className="text-muted">Sample delivery fee</dt>
                <dd className="font-medium text-foreground">
                  {formatNaira(order.deliveryFee)}
                </dd>
              </div>
              <div className="mt-2 flex justify-between gap-4 border-t border-border pt-4 text-base">
                <dt className="font-semibold text-foreground">Sample total</dt>
                <dd className="font-semibold text-foreground">
                  {formatNaira(order.total)}
                </dd>
              </div>
            </dl>
          </section>

          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/shop" variant="secondary">
              Continue shopping
            </ButtonLink>
            <ButtonLink
              href={`/account/orders/${order.id}`}
              variant="outline"
            >
              Track this demo order
            </ButtonLink>
          </div>
        </div>
      </Container>
    </main>
  );
}
