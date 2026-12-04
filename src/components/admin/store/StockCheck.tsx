"use client";

// Stock check: for a period, each item's stock at the start, what was added,
// sold and removed, and what should be on the shelf now. Staff who can
// correct stock enter what they count; anything missing goes to the Super
// Admin to approve (backend migration 040).
import { useCallback, useEffect, useMemo, useState } from "react";
import { DataTable } from "@/components/admin/ui/DataTable";
import { StatCard, StatGrid } from "@/components/admin/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/auth-context";
import {
  fetchStockCheck,
  lagosToday,
  optionsText,
  saveStockCount,
  type StockCheck as StockCheckData,
  type StockCheckRow,
} from "@/services/storeSalesApi";
import { dateTimeOf } from "./StoreBits";

type Period = "today" | "7" | "30" | "custom";

function daysAgo(days: number): string {
  const [year, month, day] = lagosToday().split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1, day! - days));
  return date.toISOString().slice(0, 10);
}

function sinceFor(period: Period, custom: string): string {
  if (period === "today") return lagosToday();
  if (period === "7") return daysAgo(6);
  if (period === "30") return daysAgo(29);
  return custom || lagosToday();
}

const PAGE = 100;

function DifferenceCell({ expected, counted }: { expected: number; counted: number | null }) {
  if (counted === null) return <span className="text-muted">—</span>;
  const diff = counted - expected;
  if (diff === 0) return <span className="font-semibold text-success">Matches</span>;
  return diff < 0 ? (
    <span className="font-semibold text-danger">Short {-diff}</span>
  ) : (
    <span className="font-semibold text-success">Over {diff}</span>
  );
}

export function StockCheck() {
  const toast = useToast();
  const { account } = useAuth();
  const canCount = account?.permissions.includes("inventory.adjust") ?? false;
  const superAdmin = account?.roles.includes("admin") ?? false;
  const [period, setPeriod] = useState<Period>("today");
  const [custom, setCustom] = useState(lagosToday());
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [data, setData] = useState<StockCheckData | null>(null);
  const [error, setError] = useState("");
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const since = sinceFor(period, custom);

  // Search as you type, a moment after typing stops.
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await fetchStockCheck(since, search));
      setShown(PAGE);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The stock check didn't load.");
    }
  }, [since, search]);

  useEffect(() => {
    void load();
  }, [load]);

  const categories = useMemo(() => [...new Set((data?.rows ?? []).map((row) => row.categoryName))].sort(), [data]);
  const counted = (row: StockCheckRow): number | null => {
    const text = counts[row.variantId]?.trim();
    if (!text) return null;
    const value = Number(text);
    return Number.isInteger(value) && value >= 0 ? value : null;
  };
  const rows = (data?.rows ?? []).filter((row) => {
    if (category && row.categoryName !== category) return false;
    if (onlyDifferences) {
      const value = counted(row);
      return value !== null && value !== row.expectedNow;
    }
    return true;
  });
  const entered = (data?.rows ?? []).filter((row) => counted(row) !== null);
  const short = entered.filter((row) => counted(row)! < row.expectedNow);
  const shortUnits = short.reduce((sum, row) => sum + row.expectedNow - counted(row)!, 0);
  const totals = data?.totals;

  async function save() {
    setSaving(true);
    try {
      const result = await saveStockCount(
        entered.map((row) => ({ variantId: row.variantId, counted: counted(row)! })),
        note,
      );
      const parts = [
        `${result.items} item${result.items === 1 ? "" : "s"} counted.`,
        result.shortUnits ? `${result.shortUnits} unit${result.shortUnits === 1 ? "" : "s"} missing.` : "Nothing missing.",
        result.waitingApproval ? `The missing units wait for the Super Admin to approve before stock changes.` : "",
      ].filter(Boolean);
      toast(parts.join(" "), { tone: result.shortUnits ? "warning" : "success", title: "Count saved" });
      setCounts({});
      setNote("");
      setOnlyDifferences(false);
      await load();
    } catch (requestError) {
      toast(requestError instanceof Error ? requestError.message : "The count wasn't saved.", { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  const periods: Array<[Period, string]> = [
    ["today", "Today"],
    ["7", "7 days"],
    ["30", "30 days"],
    ["custom", "From a date"],
  ];

  return (
    <section className="grid gap-4" id="stock-check">
      <div>
        <h2 className="text-xl font-semibold">Stock check</h2>
        <p className="text-sm text-muted">
          For each item: the stock at the start of the period, what came in, what was sold, and what should be on the shelf now.
          Online orders marked &ldquo;On its way&rdquo; have left the shop, so they aren&apos;t expected on the shelf.
          {canCount
            ? " Count the shelf and type the numbers to find anything missing. Missing units only come off the stock once the Super Admin approves."
            : ""}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div aria-label="Period" className="inline-flex rounded-lg border border-border bg-white p-1" role="group">
          {periods.map(([key, label]) => (
            <button
              aria-pressed={period === key}
              className={`min-h-9 rounded-md px-3 text-sm font-medium transition-colors ${period === key ? "bg-foreground text-white" : "text-muted hover:text-foreground"}`}
              key={key}
              onClick={() => setPeriod(key)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        {period === "custom" && (
          <label className="grid gap-1 text-sm font-medium">
            Since
            <input
              className="min-h-10 rounded-md border border-border bg-white px-3 text-sm"
              max={lagosToday()}
              onChange={(event) => event.target.value && setCustom(event.target.value)}
              type="date"
              value={custom}
            />
          </label>
        )}
        <label className="grid w-full min-w-0 gap-1 text-sm font-medium sm:w-auto sm:flex-1 sm:max-w-xs">
          Find an item
          <input
            className="min-h-10 rounded-md border border-border bg-white px-3 text-sm"
            id="stock-check-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, colour, size or code"
            type="search"
            value={query}
          />
        </label>
        {categories.length > 1 && (
          <label className="grid gap-1 text-sm font-medium">
            Category
            <select
              className="min-h-10 rounded-md border border-border bg-white px-3 text-sm"
              onChange={(event) => setCategory(event.target.value)}
              value={category}
            >
              <option value="">All</option>
              {categories.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {error ? (
        <EmptyState action={<Button onClick={() => void load()} variant="outline">Try again</Button>} description={error} title="The stock check didn't load" />
      ) : !data || !totals ? (
        <div aria-busy className="h-40 animate-pulse rounded-lg bg-border/60" />
      ) : (
        <>
          <StatGrid>
            <StatCard hint={`${totals.items} item${totals.items === 1 ? "" : "s"}`} label="At the start" value={totals.startOnHand.toLocaleString()} />
            <StatCard hint="Deliveries and found units" label="Added" value={`+${totals.added.toLocaleString()}`} />
            <StatCard hint={totals.removed ? `${totals.removed} more removed by corrections` : "In the shop and sent online"} label="Sold" value={totals.sold.toLocaleString()} />
            <StatCard
              hint={
                entered.length
                  ? `${short.length} short, ${shortUnits} unit${shortUnits === 1 ? "" : "s"} missing so far`
                  : totals.outForDelivery
                    ? `${totals.outForDelivery} more out for delivery`
                    : "Units that should be on the shelf"
              }
              label="On the shelf"
              value={totals.expectedNow.toLocaleString()}
            />
          </StatGrid>

          {canCount && (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input checked={onlyDifferences} onChange={(event) => setOnlyDifferences(event.target.checked)} type="checkbox" />
                Only show items that don&apos;t match
              </label>
              {entered.length > 0 && (
                <button className="text-sm font-semibold text-brand-copper" onClick={() => setCounts({})} type="button">
                  Clear my counts
                </button>
              )}
            </div>
          )}

          <DataTable
            caption="Stock check"
            columns={[
              {
                id: "item",
                header: "Item",
                render: (row) => (
                  <div className="min-w-[10rem]">
                    <p className="font-semibold">{row.productName}</p>
                    <p className="text-xs text-muted">
                      {[optionsText(row.options), row.sku].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                ),
              },
              { id: "start", header: "Start", hideBelow: "md", cellClass: "tabular-nums", render: (row) => row.startOnHand },
              { id: "added", header: "Added", hideBelow: "lg", cellClass: "tabular-nums", render: (row) => (row.added ? `+${row.added}` : "—") },
              {
                id: "sold",
                header: "Sold",
                cellClass: "tabular-nums",
                render: (row) => {
                  const total = row.soldInStore + row.soldOnline;
                  if (!total) return "—";
                  return (
                    <span title={`${row.soldInStore} in the shop, ${row.soldOnline} online`}>
                      {total}
                      {row.soldOnline > 0 && <span className="block text-xs text-muted">{row.soldOnline} online</span>}
                    </span>
                  );
                },
              },
              { id: "removed", header: "Removed", hideBelow: "lg", cellClass: "tabular-nums", render: (row) => (row.removed ? `−${row.removed}` : "—") },
              {
                id: "out",
                header: "Out for delivery",
                hideBelow: "md",
                cellClass: "tabular-nums",
                render: (row) => (row.outForDelivery ? row.outForDelivery : "—"),
              },
              {
                id: "expected",
                header: "On the shelf",
                cellClass: "tabular-nums",
                render: (row) => (
                  <div>
                    <p className="font-semibold">{row.expectedNow}</p>
                    {row.heldForOrders > 0 && <p className="text-xs text-muted">{row.heldForOrders} kept for online orders</p>}
                    {row.outForDelivery > 0 && <p className="text-xs text-muted md:hidden">+{row.outForDelivery} out for delivery</p>}
                    {row.pendingReduction > 0 && <p className="text-xs text-warning">−{row.pendingReduction} waiting approval</p>}
                  </div>
                ),
              },
              ...(canCount
                ? [
                    {
                      id: "counted",
                      header: "Counted",
                      render: (row: StockCheckRow) => (
                        <input
                          aria-label={`Counted for ${row.productName} ${optionsText(row.options)}`}
                          className="min-h-10 w-20 rounded-md border border-border bg-white px-2 text-sm tabular-nums"
                          inputMode="numeric"
                          min={0}
                          onChange={(event) => setCounts((current) => ({ ...current, [row.variantId]: event.target.value.replace(/\D/g, "") }))}
                          placeholder="—"
                          value={counts[row.variantId] ?? ""}
                        />
                      ),
                    },
                    {
                      id: "diff",
                      header: "Shortage",
                      render: (row: StockCheckRow) => <DifferenceCell counted={counted(row)} expected={row.expectedNow} />,
                    },
                  ]
                : []),
              {
                id: "last",
                header: "Last count",
                hideBelow: "lg",
                render: (row) =>
                  row.lastCount ? (
                    <div className="text-xs">
                      <p>{dateTimeOf(row.lastCount.at)}</p>
                      <p className="text-muted">
                        {row.lastCount.by}: <DifferenceCell counted={row.lastCount.counted} expected={row.lastCount.expected} />
                      </p>
                    </div>
                  ) : (
                    <span className="text-xs text-muted">Never</span>
                  ),
              },
            ]}
            emptyState={
              <EmptyState
                description={onlyDifferences ? "Every counted item matches." : search ? "No item matches that search." : "No items in stock or moved in this period."}
                title={onlyDifferences ? "No differences" : "Nothing to show"}
              />
            }
            rowKey={(row) => row.variantId}
            rows={rows.slice(0, shown)}
          />
          {rows.length > shown && (
            <Button className="justify-self-center" onClick={() => setShown((current) => current + PAGE)} variant="outline">
              Show {Math.min(PAGE, rows.length - shown)} more of {rows.length - shown}
            </Button>
          )}

          {canCount && entered.length > 0 && (
            <Card className="sticky bottom-3 z-10 grid gap-3 border-brand-copper/40 sm:grid-cols-[1fr_auto] sm:items-end">
              <label className="grid gap-1 text-sm font-medium">
                Note (optional)
                <input
                  className="min-h-10 rounded-md border border-border bg-white px-3 text-sm"
                  maxLength={500}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="e.g. Friday count, front shelves"
                  value={note}
                />
              </label>
              <div className="grid gap-1">
                <p className="text-sm">
                  {entered.length} counted ·{" "}
                  {short.length ? <span className="font-semibold text-danger">{shortUnits} missing</span> : <span className="text-success">nothing missing</span>}
                </p>
                <Button disabled={saving} onClick={() => void save()} variant="secondary">
                  {saving ? "Saving…" : "Save count"}
                </Button>
              </div>
              {short.length > 0 && !superAdmin && (
                <p className="text-xs text-muted sm:col-span-2">The missing units are sent to the Super Admin. Stock only goes down once they approve.</p>
              )}
            </Card>
          )}

          {data.recentCounts.length > 0 && (
            <Card className="grid gap-2">
              <h3 className="font-semibold">Recent counts</h3>
              <ul className="grid gap-2 text-sm">
                {data.recentCounts.map((countRow) => (
                  <li className="flex flex-wrap justify-between gap-2 border-t border-border pt-2 first:border-0 first:pt-0" key={countRow.id}>
                    <span>
                      {dateTimeOf(countRow.at)} · {countRow.by} · {countRow.items} item{countRow.items === 1 ? "" : "s"}
                      {countRow.note ? <span className="text-muted"> · {countRow.note}</span> : null}
                    </span>
                    <span className={countRow.shortUnits ? "font-semibold text-danger" : "text-success"}>
                      {countRow.shortUnits ? `${countRow.shortUnits} missing (${countRow.shortItems} item${countRow.shortItems === 1 ? "" : "s"})` : "Nothing missing"}
                      {countRow.overUnits ? <span className="ml-2 text-muted">{countRow.overUnits} extra</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </section>
  );
}
