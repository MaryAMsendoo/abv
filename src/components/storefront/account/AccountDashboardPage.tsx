"use client";

import Link from "next/link";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeading } from "@/components/ui/PageHeading";
import { useStorefrontState } from "@/context/StorefrontState";

const dashboardCards = [
  {
    href: "/account/profile",
    label: "Profile",
    description: "Preview customer details in a temporary demo form.",
  },
  {
    href: "/account/orders",
    label: "Order history",
    description: "Review your prototype orders and status.",
  },
  {
    href: "/account/addresses",
    label: "Address book",
    description: "Manage temporary addresses for this visit.",
  },
  {
    href: "/account/cancellations",
    label: "Cancellations",
    description: "See orders cancelled in the prototype.",
  },
  {
    href: "/wishlist",
    label: "Wishlist",
    description: "Return to products you saved.",
  },
];

export function AccountDashboardPage() {
  const { addresses, isHydrated, orders, wishlistIds } = useStorefrontState();
  const processingOrders = orders.filter(
    (order) => order.status === "processing",
  ).length;

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="A local preview of the customer account area."
          eyebrow="Customer account"
          title="My account"
        />
        <p className="mt-4 rounded-md border border-brand-copper/25 bg-brand-copper/5 p-3 text-sm leading-5 text-foreground">
          Demo dashboard only. There is no signed-in customer, and account data is not linked to an identity.
        </p>
        <div className="mt-6">
          <AccountNavigation currentPath="/account" />
        </div>

        {!isHydrated ? (
          <p aria-busy="true" className="text-sm text-muted">
            Loading account preview…
          </p>
        ) : (
          <>
            <section aria-label="Account summary" className="grid gap-4 sm:grid-cols-3">
              {[
                ["Prototype orders", orders.length],
                ["Processing", processingOrders],
                ["Saved products", wishlistIds.length],
              ].map(([label, value]) => (
                <div
                  className="rounded-lg border border-border bg-white p-5"
                  key={label}
                >
                  <p className="text-sm text-muted">{label}</p>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {value}
                  </p>
                </div>
              ))}
            </section>

            <section aria-labelledby="account-shortcuts" className="mt-8">
              <h2
                className="text-lg font-semibold text-foreground"
                id="account-shortcuts"
              >
                Account shortcuts
              </h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {dashboardCards.map((card) => (
                  <li key={card.href}>
                    <Link
                      className="block h-full rounded-lg border border-border bg-white p-5 transition-colors hover:border-brand-copper"
                      href={card.href}
                    >
                      <span className="font-semibold text-foreground">
                        {card.label}
                      </span>
                      <span className="mt-1 block text-sm leading-5 text-muted">
                        {card.description}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section
              aria-labelledby="account-latest-orders"
              className="mt-8 rounded-lg border border-border bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2
                  className="text-lg font-semibold text-foreground"
                  id="account-latest-orders"
                >
                  Recent prototype orders
                </h2>
                <ButtonLink href="/account/orders" variant="outline">
                  View order history
                </ButtonLink>
              </div>
              {orders.length === 0 ? (
                <p className="mt-4 text-sm text-muted">
                  Demo orders created at checkout will appear here.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-border">
                  {orders.slice(0, 3).map((order) => (
                    <li
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                      key={order.id}
                    >
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-muted">
                          {order.items.length} product lines ·{" "}
                          {order.status[0].toUpperCase() + order.status.slice(1)}
                        </p>
                      </div>
                      <Link
                        className="text-sm font-medium text-brand-copper hover:underline"
                        href={`/account/orders/${order.id}`}
                      >
                        Track demo order
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <p className="mt-6 text-sm text-muted">
              {addresses.length} address{addresses.length === 1 ? "" : "es"}{" "}
              currently held in temporary browser memory. Address details are
              not saved to localStorage or sent to a server.
            </p>
          </>
        )}
      </Container>
    </main>
  );
}
