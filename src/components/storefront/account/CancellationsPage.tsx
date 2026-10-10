"use client";

import { useMemo } from "react";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { OrderCard } from "@/components/storefront/account/OrderCard";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useStorefrontState } from "@/context/StorefrontState";

export function CancellationsPage() {
  const { isHydrated, orders } = useStorefrontState();
  const cancelledOrders = useMemo(
    () =>
      orders
        .filter((order) => order.status === "cancelled")
        .sort(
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
          description="Orders cancelled in this browser prototype."
          eyebrow="Customer account"
          title="My cancellations"
        />
        <p className="mt-4 text-xs text-muted">
          Demo only: cancellation changes a local order status; it does not contact a store or payment provider.
        </p>
        <div className="mt-6">
          <AccountNavigation currentPath="/account/cancellations" />
        </div>
        {!isHydrated ? (
          <p aria-busy="true" className="text-sm text-muted">
            Loading prototype orders…
          </p>
        ) : cancelledOrders.length > 0 ? (
          <ul className="grid gap-4">
            {cancelledOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </ul>
        ) : (
          <EmptyState
            description="Cancelled prototype orders will appear here."
            title="No cancelled orders"
          />
        )}
      </Container>
    </main>
  );
}
