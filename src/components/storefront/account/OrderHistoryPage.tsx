"use client";

import { useMemo } from "react";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { OrderCard } from "@/components/storefront/account/OrderCard";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useStorefrontState } from "@/context/StorefrontState";

export function OrderHistoryPage() {
  const { isHydrated, orders } = useStorefrontState();
  const sortedOrders = useMemo(
    () =>
      [...orders].sort(
        (first, second) =>
          new Date(second.createdAt).getTime() -
          new Date(first.createdAt).getTime(),
      ),
    [orders],
  );

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Review your locally saved prototype orders and their simulated status."
          eyebrow="Customer account"
          title="Order history"
        />
        <p className="mt-4 text-xs text-muted">
          Demo only: these orders are stored in this browser and are not connected to a customer account.
        </p>
        <div className="mt-6">
          <AccountNavigation currentPath="/account/orders" />
        </div>

        {!isHydrated ? (
          <p aria-busy="true" className="text-sm text-muted">
            Loading prototype orders…
          </p>
        ) : sortedOrders.length > 0 ? (
          <ul className="grid gap-4">
            {sortedOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </ul>
        ) : (
          <EmptyState
            action={
              <ButtonLink href="/shop" variant="secondary">
                Explore products
              </ButtonLink>
            }
            description="Orders placed in the checkout prototype will appear here in this browser."
            title="No prototype orders yet"
          />
        )}
      </Container>
    </main>
  );
}
