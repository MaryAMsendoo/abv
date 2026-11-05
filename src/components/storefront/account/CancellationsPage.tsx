"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { OrderCard } from "@/components/storefront/account/OrderCard";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import { fetchCustomerOrders, type CustomerOrder } from "@/services/storefrontApi";

export function CancellationsPage() {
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

  const cancelledOrders = useMemo(
    () =>
      orders
        .filter((order) => order.status === "cancelled")
        .sort(
          (first, second) =>
            new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
        ),
    [orders],
  );

  return (
    <main className="flex-1 py-8 sm:py-12" id="main-content">
      <Container>
        <PageHeading
          description="Review orders you have cancelled."
          eyebrow="Customer account"
          title="My cancellations"
        />
        <p className="mt-4 text-xs text-muted">
          Once an order is cancelled, reserved stock is released back into inventory.
        </p>
        <div className="mt-6">
          <AccountNavigation currentPath="/account/cancellations" />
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
        ) : cancelledOrders.length > 0 ? (
          <ul className="mt-6 grid gap-4">
            {cancelledOrders.map((order) => (
              <OrderCard key={order.id} onOrderUpdated={loadOrders} order={order} />
            ))}
          </ul>
        ) : (
          <div className="mt-6">
            <EmptyState
              description="Orders you cancel will appear here."
              title="No cancelled orders"
            />
          </div>
        )}
      </Container>
    </main>
  );
}
