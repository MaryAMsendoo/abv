"use client";

import { useMemo, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeading } from "@/components/ui/PageHeading";
import { Select } from "@/components/ui/Input";
import { DataTable } from "@/components/admin/ui/DataTable";
import { DataNotice } from "@/components/admin/ui/DataNotice";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { StockLevelBadge } from "@/components/admin/ui/StatusBadges";
import { useAdminState } from "@/context/AdminState";
import { availableStock, stockLevel } from "@/data/admin/selectors";
import type { AdminStockRecord } from "@/data/admin/types";

const LEVEL_FILTERS = { all: "All levels", low: "Low stock", out: "Out of stock", healthy: "Healthy" };

type LevelKey = keyof typeof LEVEL_FILTERS;

export function InventoryPage() {
  const { products, stock, setStock } = useAdminState();
  const [term, setTerm] = useState("");
  const [level, setLevel] = useState<LevelKey>("all");
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const rows = useMemo(() => {
    const needle = term.trim().toLowerCase();

    return stock
      .map((record) => ({
        record,
        product: products.find((entry) => entry.id === record.productId),
      }))
      .filter((row) => row.product)
      .filter((row) => (level === "all" ? true : stockLevel(row.record) === level))
      .filter((row) =>
        needle
          ? row.product!.name.toLowerCase().includes(needle) ||
            row.product!.slug.includes(needle) ||
            row.record.sku.toLowerCase().includes(needle)
          : true,
      )
      .sort((a, b) => availableStock(a.record) - availableStock(b.record));
  }, [level, products, stock, term]);

  const counts = stock.reduce(
    (accumulator, record) => {
      const found = stockLevel(record);
      accumulator[found] += 1;
      accumulator.units += availableStock(record);
      accumulator.reserved += record.reserved;
      return accumulator;
    },
    { out: 0, low: 0, healthy: 0, units: 0, reserved: 0 } as Record<string, number>,
  );

  function commit(record: AdminStockRecord) {
    const raw = drafts[record.productId];

    if (raw === undefined) return;

    setStock(record.productId, { onHand: Number(raw) });
    setDrafts((current) => {
      const next = { ...current };
      delete next[record.productId];
      return next;
    });
  }

  function nudge(record: AdminStockRecord, delta: number) {
    setStock(record.productId, {
      onHand: Math.max(availableStock(record) + record.reserved + delta, 0),
    });
  }

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        eyebrow="Store management"
        title="Inventory"
        description="Adjust the units held on hand. Availability is on hand minus what current orders reserve."
      />

      <DataNotice>
        Stock lives in the admin records only. The shared product type has no stock field, so
        storefront carts and checkout do not read these numbers yet.
      </DataNotice>

      <StatGrid>
        <StatCard label="Units available" value={String(counts.units)} hint="Across every tracked product." />
        <StatCard label="Units reserved" value={String(counts.reserved)} hint="Held by processing orders." />
        <StatCard label="Low stock" value={String(counts.low)} hint="At or below the reorder point." />
        <StatCard label="Out of stock" value={String(counts.out)} hint="Nothing available to sell." />
      </StatGrid>

      <FilterBar
        onSearchChange={setTerm}
        resultLabel={`${rows.length} of ${stock.length} tracked products`}
        searchId="inventory-search"
        searchLabel="Search stock"
        searchPlaceholder="Product or SKU"
        searchValue={term}
      >
        <Select
          id="level-filter"
          label="Stock level"
          onChange={(event) => setLevel(event.target.value as LevelKey)}
          value={level}
        >
          {(Object.keys(LEVEL_FILTERS) as LevelKey[]).map((key) => (
            <option key={key} value={key}>
              {LEVEL_FILTERS[key]}
            </option>
          ))}
        </Select>
      </FilterBar>

      <DataTable
        caption="Stock levels tracked in the admin records"
        columns={[
          {
            id: "product",
            header: "Product",
            render: ({ record, product }) => (
              <div className="min-w-0">
                <a
                  className="font-semibold text-foreground underline-offset-4 hover:text-brand-copper hover:underline"
                  href={`/admin/products/${record.productId}`}
                >
                  {product!.name}
                </a>
                <p className="text-xs text-muted">{record.sku}</p>
              </div>
            ),
          },
          {
            id: "onHand",
            header: "On hand",
            cellClass: "tabular-nums",
            render: ({ record }) => record.onHand,
          },
          {
            hideBelow: "sm",
            id: "reserved",
            header: "Reserved",
            cellClass: "tabular-nums",
            render: ({ record }) => record.reserved,
          },
          {
            id: "available",
            header: "Available",
            cellClass: "font-semibold tabular-nums",
            render: ({ record }) => availableStock(record),
          },
          {
            hideBelow: "md",
            id: "reorder",
            header: "Reorder point",
            cellClass: "tabular-nums",
            render: ({ record }) => record.reorderPoint,
          },
          {
            id: "level",
            header: "Stock level",
            render: ({ record }) => <StockLevelBadge level={stockLevel(record)} />,
          },
          {
            id: "adjust",
            header: "Adjust on hand",
            render: ({ record, product }) => {
              const draft = drafts[record.productId] ?? String(record.onHand);
              const dirty = drafts[record.productId] !== undefined;
              const valid = Number.isInteger(Number(draft)) && Number(draft) >= 0;

              return (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    aria-label={`Take one unit off ${product!.name}`}
                    className="size-9 rounded-md border border-border text-sm font-semibold text-foreground hover:bg-surface"
                    onClick={() => nudge(record, -1)}
                    type="button"
                  >
                    −
                  </button>
                  <label className="sr-only" htmlFor={`adjust-${record.productId}`}>
                    Units on hand for {product!.name}
                  </label>
                  <input
                    aria-label={`Units on hand for ${product!.name}`}
                    className={`h-9 w-20 rounded-md border bg-surface px-2 text-sm tabular-nums focus:border-brand-copper focus:bg-white ${
                      valid ? "border-border" : "border-danger"
                    }`}
                    id={`adjust-${record.productId}`}
                    min="0"
                    onChange={(event) =>
                      setDrafts((current) => ({
                        ...current,
                        [record.productId]: event.target.value,
                      }))
                    }
                    type="number"
                    value={draft}
                  />
                  <button
                    aria-label={`Add one unit to ${product!.name}`}
                    className="size-9 rounded-md border border-border text-sm font-semibold text-foreground hover:bg-surface"
                    onClick={() => nudge(record, 1)}
                    type="button"
                  >
                    +
                  </button>
                  <button
                    className="min-h-9 rounded-md border border-foreground px-3 text-xs font-semibold text-foreground hover:bg-surface disabled:opacity-40"
                    disabled={!dirty || !valid}
                    onClick={() => commit(record)}
                    type="button"
                  >
                    Update
                  </button>
                </div>
              );
            },
          },
        ]}
        emptyState={
          <EmptyState
            description="No tracked product matches this search and stock level together."
            title="No stock matches those filters"
          />
        }
        rowKey={({ record }) => record.productId}
        rows={rows}
      />
    </div>
  );
}
