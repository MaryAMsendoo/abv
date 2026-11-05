"use client";

import { useCallback, useEffect, useState } from "react";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { OrderCard } from "@/components/storefront/account/OrderCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import { fetchCustomerOrders, type CustomerOrder } from "@/services/storefrontApi";

export function OrderHistoryPage() {
  const { account } = useAuth();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadOrders = useCallback(async () => {
    if (!account) {
      setOrders([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setLoadError("");
    try {
      setOrders(await fetchCustomerOrders());
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "We could not load your orders.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [account]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Review your past orders and their live shipping status."
          eyebrow="Customer account"
          title="Order history"
        />
        <div className="mt-6">
          <AccountNavigation currentPath="/account/orders" />
        </div>

        {isLoading ? (
          <p aria-busy="true" className="mt-8 text-sm text-muted">
            Loading your orders…
          </p>
        ) : loadError ? (
          <div className="mt-6 rounded-lg border border-danger/30 bg-danger/5 p-5" role="alert">
            <p className="text-sm text-danger">{loadError}</p>
            <Button className="mt-4" onClick={() => void loadOrders()} variant="secondary">
              Try again
            </Button>
          </div>
        ) : orders.length > 0 ? (
          <ul className="mt-6 grid gap-4">
            {orders.map((order) => (
              <OrderCard key={order.id} onOrderUpdated={loadOrders} order={order} />
            ))}
          </ul>
        ) : (
          <div className="mt-6">
            <EmptyState
              action={
                <ButtonLink href="/shop" variant="secondary">
                  Explore products
                </ButtonLink>
              }
              description="You have not placed any orders yet. Once placed, your orders will appear here."
              title="No orders yet"
            />
          </div>
        )}
      </Container>
    </main>
  );
}
