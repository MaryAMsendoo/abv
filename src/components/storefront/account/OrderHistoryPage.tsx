"use client";

import { useCallback, useEffect, useState } from "react";
import { Pagination } from "@/components/admin/ui/Pagination";
import { OrderCard } from "@/components/storefront/account/OrderCard";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import { fetchCustomerOrders, type CustomerOrder } from "@/services/storefrontApi";

const PAGE_SIZE = 10;

export function OrderHistoryPage() {
  const { account } = useAuth();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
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
      const result = await fetchCustomerOrders({ page, limit: PAGE_SIZE });
      setOrders(result.orders);
      setTotal(result.pagination.total);
      // This page emptied (its last order moved elsewhere): step back one.
      if (result.orders.length === 0 && page > 1) setPage(page - 1);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "We could not load your orders.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [account, page]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <div>
      <div>
        <PageHeading
          description="Your orders and where they are."
          eyebrow="My account"
          title="Order history"
        />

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
          <>
            <ul className="mt-6 grid gap-4">
              {orders.map((order) => (
                <OrderCard key={order.id} onOrderUpdated={loadOrders} order={order} />
              ))}
            </ul>
            <div className="mt-6">
              <Pagination
                label="orders"
                onPageChange={(next) => {
                  setPage(next);
                  window.scrollTo({ top: 0 });
                }}
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
              />
            </div>
          </>
        ) : (
          <div className="mt-6">
            <EmptyState
              action={
                <ButtonLink href="/shop" variant="secondary">
                  Explore products
                </ButtonLink>
              }
              description="When you place an order, it shows here."
              title="No orders yet"
            />
          </div>
        )}
      </div>
    </div>
  );
}
