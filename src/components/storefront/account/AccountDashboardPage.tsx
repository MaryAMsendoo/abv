"use client";

import Link from "next/link";
import { OrderItemPhotos } from "@/components/shared/OrderItemPhoto";
import { customerOrderStatusLabel } from "@/lib/status-labels";
import { useEffect, useState } from "react";
import { VerifyEmailBanner } from "@/components/storefront/account/VerifyEmailBanner";
import { OffersInvite } from "@/components/storefront/account/OffersInvite";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeading } from "@/components/ui/PageHeading";
import { useAuth } from "@/context/auth-context";
import { useStorefrontState } from "@/context/StorefrontState";
import { usePublicSettings } from "@/lib/public-settings";
import { fetchCustomerOrders, type CustomerOrder } from "@/services/storefrontApi";


export function AccountDashboardPage() {
  const { account } = useAuth();
  const { isHydrated, wishlistIds } = useStorefrontState();
  const wishlistEnabled = usePublicSettings().wishlist_enabled;
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [counts, setCounts] = useState({ all: 0, active: 0 });
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadOrders() {
      if (!account) {
        setOrders([]);
        setIsLoadingOrders(false);
        return;
      }

      setIsLoadingOrders(true);
      setOrdersError("");
      try {
        // The three newest, plus the totals for the tiles above.
        const result = await fetchCustomerOrders({ limit: 3 });
        if (active) {
          setOrders(result.orders);
          setCounts(result.counts);
        }
      } catch (error) {
        if (active) {
          setOrdersError(
            error instanceof Error ? error.message : "We could not load your orders.",
          );
        }
      } finally {
        if (active) setIsLoadingOrders(false);
      }
    }

    void loadOrders();
    return () => {
      active = false;
    };
  }, [account]);

  const activeOrders = counts.active;

  return (
    <div>
      <div>
        <PageHeading
          description={
            account
              ? `Signed in as ${account.email}.`
              : "Your orders, saved items and addresses."
          }
          eyebrow="Overview"
          title={account?.fullName ? `Welcome back, ${account.fullName.split(" ")[0]}` : "My account"}
        />
        <VerifyEmailBanner />
        <OffersInvite />

        {!isHydrated ? (
          <p aria-busy="true" className="mt-6 text-sm text-muted">
            Loading your account…
          </p>
        ) : (
          <>
            <section aria-label="Account summary" className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Total orders",
                  value: ordersError ? "—" : counts.all,
                },
                {
                  label: "Active orders",
                  value: ordersError ? "—" : activeOrders,
                },
                ...(wishlistEnabled ? [{ label: "Saved products", value: wishlistIds.length }] : []),
              ].map(({ label, value }) => (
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
              {isLoadingOrders ? (
                <p aria-busy="true" className="mt-4 text-sm text-muted">
                  Loading your recent orders…
                </p>
              ) : ordersError ? (
                <p className="mt-4 text-sm text-danger" role="alert">
                  {ordersError}
                </p>
              ) : orders.length === 0 ? (
                <p className="mt-4 text-sm text-muted">
                  No orders yet. When you order, you can follow it here.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-border">
                  {orders.slice(0, 3).map((order) => (
                    <li
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                      key={order.id}
                    >
                      <div className="flex items-center gap-3">
                      <OrderItemPhotos items={order.items} max={3} />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-muted">
                          {order.items.reduce((count, item) => count + item.quantity, 0)} item{order.items.reduce((count, item) => count + item.quantity, 0) === 1 ? "" : "s"} ·{" "}
                          <span className="font-medium text-brand-copper">
                            {customerOrderStatusLabel(order.status)}
                          </span>
                        </p>
                      </div>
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
      </div>
    </div>
  );
}
