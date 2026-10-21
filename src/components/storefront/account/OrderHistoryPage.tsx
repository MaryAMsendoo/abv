"use client";

import { useEffect, useMemo, useState } from "react";
import { AccountNavigation } from "@/components/storefront/account/AccountNavigation";
import { OrderCard } from "@/components/storefront/account/OrderCard";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import { useStorefrontState } from "@/context/StorefrontState";
import { fetchCustomerOrders, type CustomerOrder } from "@/services/storefrontApi";
import type { MockOrder } from "@/types/order";

function mapCustomerOrderToMock(order: CustomerOrder): MockOrder {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    customer: {
      fullName: order.recipientNameSnapshot,
      email: order.recipientEmailSnapshot ?? "",
      phone: order.recipientPhoneSnapshot,
      streetAddress: order.streetSnapshot,
      apartment: order.apartmentSnapshot ?? undefined,
      city: order.citySnapshot,
    },
    paymentMethod: order.paymentMethod as MockOrder["paymentMethod"],
    paymentStatus: order.paymentStatus as MockOrder["paymentStatus"],
    paymentReceiptUrl: order.paymentReceiptUrl,
    paystackReference: order.paystackReference,
    status: order.status as MockOrder["status"],
    subtotal: order.subtotalKobo / 100,
    deliveryFee: order.deliveryFeeKobo / 100,
    total: order.totalKobo / 100,
    items: order.items.map((item) => ({
      key: item.id,
      productId: item.productId ?? item.id,
      quantity: item.quantity,
      variants: item.selectedOptionsSnapshot ?? {},
      name: item.productNameSnapshot,
      slug: (item.productId ?? item.id).toLowerCase(),
      image: "/brand/logo.svg",
      imageAlt: item.productNameSnapshot,
      unitPrice: item.unitPriceKobo / 100,
    })),
  };
}

export function OrderHistoryPage() {
  const { account } = useAuth();
  const { isHydrated, orders: localOrders } = useStorefrontState();
  const [liveOrders, setLiveOrders] = useState<CustomerOrder[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  async function loadOrders() {
    if (!account) {
      setIsLoading(false);
      return;
    }

    try {
      const data = await fetchCustomerOrders();
      setLiveOrders(data);
    } catch {
      // Fallback to local
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadOrders();
  }, [account]);

  const displayOrders = useMemo(() => {
    if (liveOrders && liveOrders.length > 0) {
      return liveOrders.map(mapCustomerOrderToMock);
    }
    return [...localOrders].sort(
      (first, second) =>
        new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime(),
    );
  }, [liveOrders, localOrders]);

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

        {isLoading || !isHydrated ? (
          <p aria-busy="true" className="mt-8 text-sm text-muted">
            Loading your orders…
          </p>
        ) : displayOrders.length > 0 ? (
          <ul className="mt-6 grid gap-4">
            {displayOrders.map((order) => (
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
