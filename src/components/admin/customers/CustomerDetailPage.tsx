"use client";

import { useParams } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { OrderStatusBadge } from "@/components/admin/ui/StatusBadges";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { useAdminState } from "@/context/AdminState";
import { formatDate, formatDateTime, formatOrderCount } from "@/data/admin/format";
import { isRevenueBearing } from "@/data/admin/selectors";
import { formatNaira } from "@/lib/currency";

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { customers, orders } = useAdminState();

  const customer = customers.find((entry) => entry.id === id);
  const theirs = orders.filter((order) => order.customerId === id);

  if (!customer) {
    return (
      <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
        <PageHeading eyebrow="Store management" title="Customer" />
        <EmptyState
          action={
            <ButtonLink href="/admin/customers" variant="outline">
              Back to customers
            </ButtonLink>
          }
          description="No sample directory entry carries this identifier."
          title="Customer not found"
        />
      </div>
    );
  }

  const value = theirs
    .filter((order) => isRevenueBearing(order.status))
    .reduce((sum, order) => sum + order.total, 0);
  const delivered = theirs.filter((order) => order.status === "delivered").length;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        description={`Sample entry added ${formatDate(customer.joinedAt)}`}
        eyebrow="Store management"
        title={customer.name}
        action={
          <ButtonLink href="/admin/customers" variant="outline">
            Back to customers
          </ButtonLink>
        }
      />

      <DataNotice tone="warning">
        Every value on this page belongs to an invented sample record used for layout testing. It
        is not a real person, and nothing is written to storage.
      </DataNotice>

      <StatGrid>
        <StatCard label="Orders" value={String(theirs.length)} hint={formatOrderCount(theirs.length)} />
        <StatCard label="Delivered" value={String(delivered)} hint="Completed in the sample records." />
        <StatCard label="Recorded value" value={formatNaira(value)} hint="Cancelled orders excluded." />
        <StatCard
          label="Average order"
          value={formatNaira(theirs.length ? Math.round(value / theirs.length) : 0)}
          hint="Across non-cancelled orders."
        />
      </StatGrid>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">
            Contact details
          </h2>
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
              <dt className="text-muted">City</dt>
              <dd className="text-foreground">{customer.city}</dd>
            </div>
            <div>
              <dt className="text-muted">Account created</dt>
              <dd className="text-foreground">{formatDateTime(customer.joinedAt)}</dd>
            </div>
          </dl>
          <p className="mt-5 text-xs leading-5 text-muted">
            The storefront keeps no account records: the profile form and address book are
            page-local state, so there is nothing to sync this view against.
          </p>
        </Card>

        <div>
          <h2 className="mb-3 text-lg font-semibold text-foreground">Order history</h2>
          <DataTable
            caption={`Orders recorded for ${customer.name}`}
            columns={[
              {
                id: "order",
                header: "Order",
                render: (order) => (
                  <a
                    className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                    href={`/admin/orders/${order.id}`}
                  >
                    {order.orderNumber}
                  </a>
                ),
              },
              {
                id: "placed",
                header: "Placed at",
                render: (order) => (
                  <span className="text-muted">{formatDateTime(order.createdAt)}</span>
                ),
              },
              {
                id: "status",
                header: "Status",
                render: (order) => <OrderStatusBadge status={order.status} />,
              },
              {
                id: "total",
                header: "Total",
                cellClass: "text-right font-semibold tabular-nums",
                render: (order) => formatNaira(order.total),
              },
            ]}
            emptyState={
              <EmptyState
                description="This sample entry is not referenced by any order record."
                title="No orders yet"
              />
            }
            rowKey={(order) => order.id}
            rows={theirs}
          />
        </div>
      </div>
    </div>
  );
}
