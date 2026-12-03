"use client";

import { stockChangeLabel } from "@/lib/status-labels";
import { useEffect, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { FilterBar } from "@/components/admin/ui/FilterBar";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { StockLevelBadge } from "@/components/admin/ui/StatusBadges";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { PageHeading } from "@/components/ui/PageHeading";
import Link from "next/link";
import { LinkBarcodeModal, StockReview } from "@/components/admin/store/StockReview";
import { ReceiveStockModal } from "@/components/admin/store/ReceiveStock";
import { fetchStockFlags, fetchStockRequests } from "@/services/storeSalesApi";
import { useToast } from "@/components/ui/Toast";
import { formatDateTime } from "@/data/admin/format";
import { useAuth } from "@/context/auth-context";
import {
  adjustAdminInventory,
  fetchAdminInventory,
  fetchAdminInventoryMovements,
  type AdminInventoryMovement,
  type AdminInventoryRecord,
  type Pagination,
} from "@/services/adminInventoryApi";

const PAGE_SIZE = 20;
const HISTORY_PAGE_SIZE = 10;

const LEVEL_FILTERS = {
  all: "All levels",
  low: "Low stock",
  out: "Out of stock",
  healthy: "Healthy",
} as const;

type LevelFilter = keyof typeof LEVEL_FILTERS;

export function InventoryPage() {
  const toast = useToast();
  const { account } = useAuth();
  const canAdjust = account?.permissions.includes("inventory.adjust") ?? false;
  const [records, setRecords] = useState<AdminInventoryRecord[]>([]);
  const [summary, setSummary] = useState({
    unitsAvailable: 0,
    unitsReserved: 0,
    lowStock: 0,
    outOfStock: 0,
  });
  const [searchValue, setSearchValue] = useState("");
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<LevelFilter>("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: PAGE_SIZE,
    totalPages: 0,
  });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [adjustError, setAdjustError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [historyVariantId, setHistoryVariantId] = useState<string | null>(null);
  const [history, setHistory] = useState<AdminInventoryMovement[]>([]);
  const [historyPagination, setHistoryPagination] = useState<Pagination | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyRetry, setHistoryRetry] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [tab, setTab] = useState<"all" | "review">("all");
  // ?tab=review (from the Dashboard) opens the items to review.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "review") setTab("review");
  }, []);
  const [toReview, setToReview] = useState(0);
  const [linking, setLinking] = useState<AdminInventoryRecord | null>(null);
  const [receiving, setReceiving] = useState(false);

  // How many items wait for a recount or a reduction approval (shown on the tab).
  useEffect(() => {
    let active = true;
    Promise.all([fetchStockFlags("open"), fetchStockRequests("pending").catch(() => [])])
      .then(([flags, requests]) => active && setToReview(flags.length + requests.length))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [retry]);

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

    fetchAdminInventory({ search, level, page, limit: PAGE_SIZE })
      .then((response) => {
        if (!active) return;
        setRecords(response.data);
        setSummary(response.summary);
        setPagination(response.pagination);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load inventory.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, level, page, retry]);

  useEffect(() => {
    if (!historyVariantId) return;
    let active = true;
    setHistoryLoading(true);
    setHistoryError("");
    fetchAdminInventoryMovements({
      variantId: historyVariantId,
      page: historyPage,
      limit: HISTORY_PAGE_SIZE,
    })
      .then((response) => {
        if (!active) return;
        setHistory(response.data);
        setHistoryPagination(response.pagination);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setHistoryError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load inventory history.",
        );
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [historyVariantId, historyPage, historyRetry]);

  async function saveAdjustment(record: AdminInventoryRecord) {
    const raw = drafts[record.variantId];
    const note = notes[record.variantId]?.trim() ?? "";
    if (raw === undefined || !note) return;
    const onHand = Number(raw);
    if (!Number.isSafeInteger(onHand) || onHand < record.reserved) return;

    setSavingId(record.variantId);
    setAdjustError("");
    try {
      const saved = await adjustAdminInventory({ variantId: record.variantId, onHand, note });
      if (saved.waitingApproval) {
        toast(
          `Lowering ${record.productName} to ${onHand} is sent to the Super Admin. The stock stays at ${record.onHand} until they approve.`,
          { tone: "info", title: "Waiting for approval" },
        );
      }
      setDrafts((current) => {
        const next = { ...current };
        delete next[record.variantId];
        return next;
      });
      setNotes((current) => {
        const next = { ...current };
        delete next[record.variantId];
        return next;
      });
      setRetry((current) => current + 1);
      if (historyVariantId === record.variantId) {
        setHistoryPage(1);
        setHistoryRetry((current) => current + 1);
      }
    } catch (requestError) {
      setAdjustError(
        requestError instanceof Error
          ? requestError.message
          : "Stock adjustment failed.",
      );
    } finally {
      setSavingId(null);
    }
  }

  function showHistory(record: AdminInventoryRecord) {
    setHistoryVariantId((current) =>
      current === record.variantId ? null : record.variantId,
    );
    setHistoryPage(1);
    setHistory([]);
    setHistoryPagination(null);
  }

  const historyRecord = records.find(
    (record) => record.variantId === historyVariantId,
  );

  return (
    <div className="mx-auto grid w-full max-w-[var(--content-width)] gap-8">
      <PageHeading
        action={
          <div className="flex flex-wrap gap-2">
            {canAdjust && <Button onClick={() => setReceiving(true)} variant="secondary">Receive stock</Button>}
            <Link className="inline-flex min-h-11 items-center rounded-md border border-border bg-white px-4 text-sm font-semibold hover:bg-surface" href="/admin/inventory/labels">
              Print labels
            </Link>
          </div>
        }
        eyebrow="Products"
        title="Stock"
        description="How many of each item you have, and what's held for orders waiting to be paid."
      />

      <StatGrid>
        <StatCard label="Units available" value={String(summary.unitsAvailable)} hint="On hand minus order reservations." />
        <StatCard label="Held for orders" value={String(summary.unitsReserved)} hint="Held by current orders." />
        <StatCard label="Items running low" value={String(summary.lowStock)} hint="At or below their reorder point." />
        <StatCard label="Items sold out" value={String(summary.outOfStock)} hint="Nothing currently available to sell." />
      </StatGrid>

      <div className="flex gap-1 border-b border-border" role="tablist">
        {(["all", "review"] as const).map((key) => (
          <button
            aria-selected={tab === key}
            className={`-mb-px min-h-11 border-b-2 px-4 text-sm font-semibold ${
              tab === key ? "border-brand-copper text-foreground" : "border-transparent text-muted hover:text-foreground"
            }`}
            key={key}
            onClick={() => setTab(key)}
            role="tab"
            type="button"
          >
            {key === "all" ? "All items" : `To review${toReview ? ` (${toReview})` : ""}`}
          </button>
        ))}
      </div>

      {tab === "review" ? (
        <StockReview canAdjust={canAdjust} onChanged={() => setRetry((current) => current + 1)} />
      ) : (
      <>
      <FilterBar
        onSearchChange={setSearchValue}
        resultLabel={`${loading ? "Loading" : records.length} of ${pagination.total} variants`}
        searchId="inventory-search"
        searchLabel="Search inventory"
        searchPlaceholder="Product, SKU or supplier barcode"
        searchValue={searchValue}
      >
        <Select
          id="level-filter"
          label="Stock level"
          onChange={(event) => {
            setPage(1);
            setLevel(event.target.value as LevelFilter);
          }}
          value={level}
        >
          {(Object.keys(LEVEL_FILTERS) as LevelFilter[]).map((key) => (
            <option key={key} value={key}>{LEVEL_FILTERS[key]}</option>
          ))}
        </Select>
      </FilterBar>

      {adjustError && (
        <p className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
          {adjustError}
        </p>
      )}

      {error ? (
        <EmptyState
          action={<Button onClick={() => setRetry((current) => current + 1)} variant="outline">Try again</Button>}
          description={error}
          title="Stock didn't load"
        />
      ) : loading ? (
        <p aria-live="polite" className="py-8 text-center text-sm text-muted" role="status">
          Loading inventory...
        </p>
      ) : (
        <>
          <DataTable
            caption="Stock for each item"
            columns={[
              {
                id: "product",
                header: "Item",
                render: (record) => (
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{record.productName}</p>
                    <p className="text-xs text-muted">{record.sku}</p>
                    {record.options && <p className="text-xs text-muted">{record.options}</p>}
                    {record.supplierBarcode && <p className="text-xs text-muted">Supplier barcode: {record.supplierBarcode}</p>}
                    <span className="mt-1 flex flex-wrap gap-x-3">
                      <Link className="text-xs font-semibold text-brand-copper" href={`/admin/inventory/labels?sku=${encodeURIComponent(record.sku)}`}>
                        Label
                      </Link>
                      {canAdjust && (
                        <button
                          className="text-xs font-semibold text-brand-copper"
                          onClick={() => setLinking(record)}
                          type="button"
                        >
                          {record.supplierBarcode ? "Change supplier barcode" : "Link supplier barcode"}
                        </button>
                      )}
                    </span>
                  </div>
                ),
              },
              { id: "onHand", header: "In stock", cellClass: "tabular-nums", render: (record) => record.onHand },
              { id: "reserved", header: "Held for orders", hideBelow: "sm", cellClass: "tabular-nums", render: (record) => record.reserved },
              { id: "available", header: "Available", cellClass: "font-semibold tabular-nums", render: (record) => record.available },
              { id: "reorder", header: "Low at", hideBelow: "md", cellClass: "tabular-nums", render: (record) => record.reorderPoint },
              { id: "level", header: "Stock level", render: (record) => <StockLevelBadge level={record.level} /> },
              {
                id: "adjust",
                header: canAdjust ? "Set on hand" : "Adjustment",
                render: (record) => canAdjust ? (
                  <div className="grid min-w-48 gap-2">
                    <Input
                      aria-label={`Set on-hand stock for ${record.productName} (${record.sku})`}
                      className="min-h-9 px-2 py-1"
                      id={`stock-${record.variantId}`}
                      label={`Units for ${record.sku}`}
                      min={record.reserved}
                      onChange={(event) => setDrafts((current) => ({
                        ...current,
                        [record.variantId]: event.target.value,
                      }))}
                      type="number"
                      value={drafts[record.variantId] ?? String(record.onHand)}
                    />
                    <input
                      aria-label={`Adjustment reason for ${record.sku}`}
                      className="min-h-9 rounded-md border border-border bg-surface px-2 text-xs"
                      maxLength={500}
                      onChange={(event) => setNotes((current) => ({
                        ...current,
                        [record.variantId]: event.target.value,
                      }))}
                      placeholder="Reason for adjustment"
                      value={notes[record.variantId] ?? ""}
                    />
                    <Button
                      className="min-h-9 px-3 py-1 text-xs"
                      disabled={
                        savingId === record.variantId ||
                        drafts[record.variantId] === undefined ||
                        Number(drafts[record.variantId]) === record.onHand ||
                        !notes[record.variantId]?.trim() ||
                        !Number.isSafeInteger(Number(drafts[record.variantId])) ||
                        Number(drafts[record.variantId]) < record.reserved
                      }
                      onClick={() => void saveAdjustment(record)}
                      variant="outline"
                    >
                      {savingId === record.variantId ? "Saving..." : "Save adjustment"}
                    </Button>
                  </div>
                ) : <span className="text-sm text-muted">Read only</span>,
              },
              {
                id: "history",
                header: "History",
                render: (record) => (
                  <Button
                    className="min-h-9 px-3 py-1 text-xs"
                    onClick={() => showHistory(record)}
                    variant="outline"
                  >
                    {historyVariantId === record.variantId ? "Hide" : "View"}
                  </Button>
                ),
              },
            ]}
            emptyState={
              <EmptyState
                description="Nothing matches that search or filter."
                title="Nothing found"
              />
            }
            rowKey={(record) => record.variantId}
            rows={records}
          />

          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted">
              Page {page} of {Math.max(pagination.totalPages, 1)}
            </p>
            <div className="flex gap-2">
              <Button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} variant="outline">Previous</Button>
              <Button disabled={page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)} variant="outline">Next</Button>
            </div>
          </div>

          {historyVariantId && (
            <section className="grid gap-4 rounded-lg border border-border bg-white p-5 shadow-[var(--shadow-card)]">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Stock history</h2>
                {historyRecord && <p className="text-sm text-muted">{historyRecord.productName} · {historyRecord.sku}</p>}
              </div>
              {historyError ? (
                <div className="grid gap-3 text-sm text-danger" role="alert">
                  <p>{historyError}</p>
                  <Button onClick={() => setHistoryRetry((current) => current + 1)} variant="outline">Retry history</Button>
                </div>
              ) : historyLoading ? (
                <p className="text-sm text-muted" role="status">Loading movement history...</p>
              ) : history.length === 0 ? (
                <p className="text-sm text-muted">No stock movements have been recorded.</p>
              ) : (
                <DataTable
                  caption="Inventory movement history"
                  columns={[
                    { id: "date", header: "Date", render: (movement) => formatDateTime(movement.createdAt) },
                    { id: "type", header: "Type", render: (movement) => <span>{stockChangeLabel(movement.type)}</span> },
                    { id: "delta", header: "Change in stock", cellClass: "tabular-nums", render: (movement) => movement.onHandDelta > 0 ? `+${movement.onHandDelta}` : String(movement.onHandDelta) },
                    { id: "reservedDelta", header: "Change in held", cellClass: "tabular-nums", render: (movement) => movement.reservedDelta > 0 ? `+${movement.reservedDelta}` : String(movement.reservedDelta) },
                    { id: "actor", header: "Changed by", render: (movement) => movement.actorName ?? "Former staff account" },
                    { id: "note", header: "Reason", render: (movement) => movement.note ?? "—" },
                  ]}
                  rowKey={(movement) => movement.id}
                  rows={history}
                />
              )}
              {historyPagination && historyPagination.totalPages > 1 && (
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm text-muted">Page {historyPage} of {historyPagination.totalPages}</p>
                  <div className="flex gap-2">
                    <Button disabled={historyPage <= 1} onClick={() => setHistoryPage((current) => current - 1)} variant="outline">Previous</Button>
                    <Button disabled={historyPage >= historyPagination.totalPages} onClick={() => setHistoryPage((current) => current + 1)} variant="outline">Next</Button>
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}
      </>
      )}

      <ReceiveStockModal
        onClose={() => setReceiving(false)}
        onSaved={() => setRetry((current) => current + 1)}
        open={receiving}
      />

      <LinkBarcodeModal
        item={linking}
        onClose={() => setLinking(null)}
        onSaved={() => setRetry((current) => current + 1)}
      />
    </div>
  );
}
