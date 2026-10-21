"use client";

import Link from "next/link";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import { useStorefrontState } from "@/context/StorefrontState";

const dashboardCards = [
  {
    href: "/account/profile",
    label: "Profile",
    description: "View and update your verified profile details.",
  },
  {
    href: "/account/orders",
    label: "Order history",
    description: "Review your orders and track their delivery status.",
  },
  {
    href: "/account/addresses",
    label: "Address book",
    description: "Manage your saved delivery destinations.",
  },
  {
    href: "/account/cancellations",
    label: "Cancellations",
    description: "Review cancelled orders.",
  },
  {
    href: "/wishlist",
    label: "Wishlist",
    description: "Return to products you saved for later.",
  },
];

export function AccountDashboardPage() {
  const { account } = useAuth();
  const { addresses, isHydrated, orders, wishlistIds } = useStorefrontState();
  const processingOrders = orders.filter(
    (order) => order.status === "processing",
  ).length;

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description={
            account
              ? `Signed in as ${account.email}. View your orders, saved products, and delivery addresses.`
              : "View your orders, saved products, profile, and addresses."
          }
          eyebrow="Customer account"
          title={account?.fullName ? `Welcome back, ${account.fullName.split(" ")[0]}` : "My account"}
        />
        <div className="mt-6">
          <AccountNavigation currentPath="/account" />
        </div>

        {!isHydrated ? (
          <p aria-busy="true" className="mt-6 text-sm text-muted">
            Loading your account…
          </p>
        ) : (
          <>
            <section aria-label="Account summary" className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                ["Total orders", orders.length],
                ["Active / Processing", processingOrders],
                ["Saved products", wishlistIds.length],
              ].map(([label, value]) => (
                <div
                  className="rounded-lg border border-border bg-white p-5 shadow-xs"
                  key={label}
                >
                  <p className="text-sm font-medium text-muted">{label}</p>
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
                      className="block h-full rounded-lg border border-border bg-white p-5 transition-colors hover:border-brand-copper hover:shadow-xs"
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
                  Recent orders
                </h2>
                <ButtonLink href="/account/orders" variant="outline">
                  View all orders
                </ButtonLink>
              </div>
              {orders.length === 0 ? (
                <p className="mt-4 text-sm text-muted">
                  No orders placed yet. Products you order will appear here with live tracking.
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
                          {order.items.length} item{order.items.length === 1 ? "" : "s"} ·{" "}
                          <span className="font-medium text-brand-copper">
                            {order.status[0].toUpperCase() + order.status.slice(1)}
                          </span>
                        </p>
                      </div>
                      <Link
                        className="text-sm font-medium text-brand-copper hover:underline"
                        href={`/account/orders/${order.id}`}
                      >
                        Track order
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </Container>
    </main>
  );
}
