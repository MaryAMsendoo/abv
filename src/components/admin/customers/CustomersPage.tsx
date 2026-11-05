"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { formatDate } from "@/data/admin/format";
import { formatNaira } from "@/lib/currency";
import {
  fetchAdminCustomers,
  type AdminCustomerSummary,
} from "@/services/adminCustomersApi";

const PAGE_SIZE = 20;

export function CustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([]);
  const [searchValue, setSearchValue] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchValue.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchValue]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    fetchAdminCustomers({ search, page, limit: PAGE_SIZE })
      .then((response) => {
        if (!active) return;
        setCustomers(response.customers);
        setTotal(response.pagination.total);
        setTotalPages(response.pagination.totalPages);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load customer records.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, page, retry]);

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Customers"
        description="Registered customer accounts and their recorded order activity."
      />

      <StatGrid>
        <StatCard
          label="Customer accounts"
          value={String(total)}
          hint="Matching registered accounts."
        />
      </StatGrid>

      <FilterBar
        onSearchChange={setSearchValue}
        resultLabel={`${loading ? "Loading" : customers.length} of ${total} accounts`}
        searchId="customer-search"
        searchLabel="Search customers"
        searchPlaceholder="Name or email"
        searchValue={searchValue}
      />

      {error ? (
        <EmptyState
          action={
            <Button onClick={() => setRetry((current) => current + 1)} variant="outline">
              Try again
            </Button>
          }
          description={error}
          title="Customer records unavailable"
        />
      ) : loading ? (
        <p aria-live="polite" className="py-8 text-center text-sm text-muted" role="status">
          Loading customer records...
        </p>
      ) : (
        <>
          <DataTable
            caption="Registered customer accounts and order summaries"
            columns={[
              {
                id: "customer",
                header: "Customer",
                render: (customer) => (
                  <div className="min-w-0">
                    <Link
                      className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                      href={`/admin/customers/${customer.id}`}
                    >
                      {customer.fullName}
                    </Link>
                    <p className="truncate text-xs text-muted">{customer.email}</p>
                  </div>
                ),
              },
              {
                id: "phone",
                header: "Phone",
                hideBelow: "md",
                render: (customer) => <span className="text-muted">{customer.phone}</span>,
              },
              {
                id: "orders",
                header: "Orders",
                cellClass: "tabular-nums",
                render: (customer) => customer.orderCount,
              },
              {
                id: "paid",
                header: "Paid total",
                cellClass: "tabular-nums",
                render: (customer) =>
                  formatNaira(Number(customer.paidTotalKobo) / 100),
              },
              {
                id: "lastOrder",
                header: "Last order",
                hideBelow: "lg",
                render: (customer) =>
                  customer.lastOrderAt ? formatDate(customer.lastOrderAt) : "None",
              },
              {
                id: "joined",
                header: "Joined",
                hideBelow: "lg",
                render: (customer) => formatDate(customer.createdAt),
              },
            ]}
            emptyState={
              <EmptyState
                description="No registered customer matches this search."
                title="No customers found"
              />
            }
            rowKey={(customer) => customer.id}
            rows={customers}
          />

          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted">
              Page {page} of {Math.max(totalPages, 1)}
            </p>
            <div className="flex gap-2">
              <Button
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                variant="outline"
              >
                Previous
              </Button>
              <Button
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                variant="outline"
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
