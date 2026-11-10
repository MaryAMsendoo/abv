"use client";

import { orderStatusLabel, paymentStatusLabel } from "@/lib/status-labels";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataTable } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { formatDate, formatDateTime } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import {
  fetchAdminCustomer,
  type AdminCustomerDetail as CustomerRecord,
} from "@/services/adminCustomersApi";

export function CustomerDetailPage({ customerId }: { customerId: string }) {
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchAdminCustomer(customerId)
      .then((response) => {
        if (active) setCustomer(response);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setCustomer(null);
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load this customer.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [customerId, retry]);

  if (loading) {
    return <p className="py-12 text-center text-sm text-muted" role="status">Loading customer record...</p>;
  }

  if (error || !customer) {
    const notFound = error.toLowerCase().includes("customer not found");
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
        <PageHeading eyebrow="Customers" title="Customer" />
        <EmptyState
          action={
            notFound ? (
              <ButtonLink href="/admin/customers" variant="outline">
                Back to customers
              </ButtonLink>
            ) : (
              <Button onClick={() => setRetry((current) => current + 1)} variant="outline">
                Try again
              </Button>
            )
          }
          description={error || "This customer couldn't be found."}
          title={notFound ? "Customer not found" : "Customer record unavailable"}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        description={`Joined ${formatDate(customer.createdAt)}`}
        eyebrow="Customers"
        title={customer.fullName}
        action={
          <ButtonLink href="/admin/customers" variant="outline">
            Back to customers
          </ButtonLink>
        }
      />

      <StatGrid>
        <StatCard label="Orders" value={String(customer.orderCount)} hint="All recorded orders." />
        <StatCard
          label="Delivered"
          value={String(customer.deliveredOrderCount)}
          hint="Orders marked delivered."
        />
        <StatCard
          label="Collected payments"
          value={formatNaira(Number(customer.paidTotalKobo) / 100)}
          hint="Only orders recorded as paid."
        />
        <StatCard
          label="Last order"
          value={customer.lastOrderAt ? formatDate(customer.lastOrderAt) : "None"}
          hint="Most recent recorded order date."
        />
      </StatGrid>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="grid content-start gap-6">
          <Card>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
                Contact details
              </h2>
              <Badge tone={customer.status === "active" ? "success" : "warning"}>
                {customer.status}
              </Badge>
            </div>
            <dl className="mt-4 grid gap-4 text-sm">
              <div>
                <dt className="text-muted">Email</dt>
                <dd className="break-all text-foreground">{customer.email}</dd>
              </div>
              <div>
                <dt className="text-muted">Phone</dt>
                <dd className="text-foreground">{customer.phone}</dd>
              </div>
              <div>
                <dt className="text-muted">Account created</dt>
                <dd className="text-foreground">{formatDateTime(customer.createdAt)}</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
              Saved addresses
            </h2>
            {customer.addresses.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No saved addresses.</p>
            ) : (
              <ul className="mt-4 grid gap-4">
                {customer.addresses.map((address) => (
                  <li className="rounded-md border border-border p-3 text-sm" key={address.id}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium text-foreground">{address.recipientName}</p>
                      {address.isDefault && <Badge tone="brand">Default</Badge>}
                    </div>
                    <p className="mt-1 text-muted">{address.recipientPhone}</p>
                    <p className="mt-2 text-foreground">
                      {address.street}
                      {address.apartment ? `, ${address.apartment}` : ""}
                      {`, ${address.city}, ${address.state}`}
                      {address.postalCode ? ` ${address.postalCode}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">Recent orders</h2>
          <DataTable
            caption={`Recent orders for ${customer.fullName}`}
            columns={[
              {
                id: "order",
                header: "Order",
                render: (order) => (
                  <span className="font-semibold text-foreground">{order.orderNumber}</span>
                ),
              },
              {
                id: "placed",
                header: "Placed",
                hideBelow: "md",
                render: (order) => formatDateTime(order.createdAt),
              },
              {
                id: "status",
                header: "Status",
                render: (order) => (
                  <span className="text-muted">{orderStatusLabel(order.status)}</span>
                ),
              },
              {
                id: "payment",
                header: "Payment",
                hideBelow: "lg",
                render: (order) => (
                  <span className="capitalize text-muted">
                    {paymentStatusLabel(order.paymentStatus)}
                  </span>
                ),
              },
              {
                id: "total",
                header: "Total",
                cellClass: "text-right font-semibold tabular-nums",
                render: (order) => formatNaira(Number(order.totalKobo) / 100),
              },
            ]}
            emptyState={
              <EmptyState
                description="No orders yet."
                title="No orders yet"
              />
            }
            rowKey={(order) => order.id}
            rows={customer.recentOrders}
          />
        </section>
      </div>
    </div>
  );
}
