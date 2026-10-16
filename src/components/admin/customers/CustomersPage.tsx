"use client";

import { useMemo, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { useAdminState } from "@/context/AdminState";
import { formatDate } from "@/data/admin/format";
import { summariseCustomers } from "@/data/admin/selectors";
import { formatNaira } from "@/lib/currency";

const SORTS = {
  value: "Highest recorded value",
  orders: "Most orders",
  recent: "Newest first",
  name: "Name A–Z",
};

type SortKey = keyof typeof SORTS;

export function CustomersPage() {
  const { customers, orders } = useAdminState();
  const [term, setTerm] = useState("");
  const [sort, setSort] = useState<SortKey>("value");

  const summaries = useMemo(() => {
    const needle = term.trim().toLowerCase();

    return summariseCustomers(customers, orders)
      .filter((summary) =>
        needle
          ? summary.name.toLowerCase().includes(needle) ||
            summary.email.includes(needle) ||
            summary.city.toLowerCase().includes(needle)
          : true,
      )
      .sort((first, second) => {
        if (sort === "name") return first.name.localeCompare(second.name);
        if (sort === "orders") return second.orderCount - first.orderCount;
        if (sort === "recent") return second.joinedAt.localeCompare(first.joinedAt);
        return second.totalValue - first.totalValue;
      });
  }, [customers, orders, sort, term]);

  const recorded = summariseCustomers(customers, orders);
  const withOrders = recorded.filter((summary) => summary.orderCount > 0).length;

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Customers"
        description="A directory of the sample accounts the order records point at."
      />

      <DataNotice tone="warning">
        These are invented sample entries used to demonstrate the layout: addresses end in
        @example.com and phone numbers use an unused range. No real customer accounts exist in
        this prototype and nothing here is stored after a reload.
      </DataNotice>

      <StatGrid>
        <StatCard label="Directory entries" value={String(recorded.length)} hint="Sample records only." />
        <StatCard
          label="With orders"
          value={String(withOrders)}
          hint="Entries the order records reference at least once."
        />
        <StatCard
          label="Accounts added this month"
          value={String(
            recorded.filter((summary) => summary.joinedAt.startsWith("2026-10")).length,
          )}
          hint="From the sample join dates."
        />
        <StatCard
          label="Average recorded value"
          value={formatNaira(
            Math.round(
              recorded.reduce((sum, summary) => sum + summary.totalValue, 0) /
                Math.max(recorded.length, 1),
            ),
          )}
          hint="Excludes cancelled orders, like every other value here."
        />
      </StatGrid>

      <FilterBar
        onSearchChange={setTerm}
        resultLabel={`${summaries.length} of ${recorded.length} entries shown`}
        searchId="customer-search"
        searchLabel="Search customers"
        searchPlaceholder="Name, email or city"
        searchValue={term}
      >
        <Select
          id="customer-sort"
          label="Sort by"
          onChange={(event) => setSort(event.target.value as SortKey)}
          value={sort}
        >
          {(Object.keys(SORTS) as SortKey[]).map((key) => (
            <option key={key} value={key}>
              {SORTS[key]}
            </option>
          ))}
        </Select>
      </FilterBar>

      <DataTable
        caption="Sample customer directory entries with order totals"
        columns={[
          {
            id: "customer",
            header: "Customer",
            render: (summary) => (
              <div className="min-w-0">
                <a
                  className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                  href={`/admin/customers/${summary.id}`}
                >
                  {summary.name}
                </a>
                <p className="truncate text-xs text-muted">{summary.email}</p>
              </div>
            ),
          },
          {
            id: "phone",
            header: "Phone",
            render: (summary) => <span className="text-muted">{summary.phone}</span>,
          },
          {
            id: "city",
            header: "City",
            render: (summary) => summary.city,
          },
          {
            id: "orders",
            header: "Orders",
            cellClass: "tabular-nums",
            render: (summary) => summary.orderCount,
          },
          {
            id: "value",
            header: "Recorded value",
            cellClass: "tabular-nums",
            render: (summary) => formatNaira(summary.totalValue),
          },
          {
            id: "last",
            header: "Last order",
            render: (summary) =>
              summary.lastOrderAt ? (
                <span className="text-muted">{formatDate(summary.lastOrderAt)}</span>
              ) : (
                <span className="text-muted">None</span>
              ),
          },
          {
            id: "joined",
            header: "Joined",
            render: (summary) => (
              <span className="text-muted">{formatDate(summary.joinedAt)}</span>
            ),
          },
        ]}
        emptyState={
          <EmptyState
            description="No directory entry matches that search."
            title="No matching customers"
          />
        }
        rowKey={(summary) => summary.id}
        rows={summaries}
      />
    </div>
  );
}
